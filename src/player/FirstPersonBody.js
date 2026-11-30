import { Euler, Matrix4, Quaternion, Vector3 } from '../engine/index.js';
import { loadGLB } from '../engine/loaders/GLTF.js';
import { SkinnedModel } from '../engine/render/Skinning.js';

const up = new Vector3( 0, 1, 0 ), lateral = new Vector3( 1, 0, 0 );
const direction = new Vector3(), bend = new Vector3(), segment = new Vector3();
const first = new Quaternion(), second = new Quaternion(), local = new Quaternion();
const target = new Vector3(), pole = new Vector3(), finger = new Vector3(), offset = new Vector3();
const end = new Quaternion(), inverse = new Quaternion(), rotation = new Euler( 0, 0, 0, 'YXZ' );
const limit = ( x, low, high ) => Math.min( high, Math.max( low, x ) );

const runWrist = new Vector3(), runElbow = new Vector3(), runHand = new Quaternion();
const radial = new Vector3(), normal = new Vector3(), handBasis = new Matrix4();
const cycle = Math.PI * 2;

// Ankle position (forward, height) and shoe pitch over one stride, starting at contact.
// The foot travels back through stance, lifts heel-first, then swings through to the next contact.
const walkForward = [ .38, .21, .015, -.18, -.36, -.26, .025, .29 ];
const walkHeight = [ 0, 0, 0, 0, .018, .092, .10, .044 ];
const walkPitch = [ -.12, 0, 0, .06, .28, .23, -.025, -.15 ];
const ankleForward = [ .35, .04, -.32, -.43, -.34, -.08, .20, .36 ];
const ankleHeight = [ 0, 0, .025, .14, .29, .31, .21, .085 ];
const anklePitch = [ -.13, .02, .36, .79, .96, .54, .06, -.18 ];

// Wrist path relative to the shoulder, starting with entry, then catch, pull and recovery.
const swimReach = [ .46, .28, .02, -.23, -.42, -.29, -.04, .24 ];
const swimDepth = [ .25, .34, .40, .36, .23, .11, .13, .21 ];
const swimSpread = [ -.05, -.04, .10, .15, .16, .27, .27, .04 ];

function sampleStride( keys, phase ) {

	const t = phase * keys.length / cycle, i = Math.floor( t ), f = t - i, n = keys.length;
	const a = keys[ ( i + n - 1 ) % n ], b = keys[ i % n ], c = keys[ ( i + 1 ) % n ], d = keys[ ( i + 2 ) % n ];
	const m = .5 * ( c - a ), k = .5 * ( d - b );
	return b + f * ( m + f * ( 3 * ( c - b ) - 2 * m - k + f * ( 2 * ( b - c ) + m + k ) ) );

}

// Both axes matter: aligning the fingers alone leaves the palm rolled toward the camera.
function handFrame( out, fingers, thumbEdge ) {

	radial.copy( thumbEdge ).addScaledVector( fingers, -thumbEdge.dot( fingers ) ).normalize();
	normal.crossVectors( radial, fingers );
	return out.setFromRotationMatrix( handBasis.makeBasis( radial, fingers, normal ) );

}

function worldRotation( skin, index ) {

	const matrix = new Matrix4().fromArray( skin.world, index * 16 );
	return new Quaternion().setFromRotationMatrix( new Matrix4().extractRotation( matrix ) ).normalize();

}

// Solve a shoulder/elbow or hip/knee triangle relative to its original, fully skinned pose.
class Limb {

	constructor( skin, names ) {

		const ids = names.map( name => skin.gltf.nodes.findIndex( n => n.name === 'Bip01 ' + name ) );
		this.joints = ids.map( i => skin.local[ i ].r );
		const [ a, b, c ] = ids.map( i => new Vector3().fromArray( skin.world, i * 16 + 12 ) );
		this.start = a;
		this.tip = c;
		this.upper = b.clone().sub( a );
		this.lower = c.clone().sub( b );
		this.a = this.upper.length();
		this.b = this.lower.length();
		this.upper.normalize();
		this.lower.normalize();
		this.parentInverse = worldRotation( skin, skin.parent[ ids[ 0 ] ] ).invert();
		this.rest = ids.map( i => worldRotation( skin, i ) );

	}

	place( goal, poleDirection, endRotation ) {

		direction.subVectors( goal, this.start );
		const distance = limit( direction.length(), Math.abs( this.a - this.b ) + .001, this.a + this.b - .001 );
		direction.normalize();
		const along = ( this.a ** 2 - this.b ** 2 + distance ** 2 ) / ( 2 * distance );
		bend.copy( poleDirection ).addScaledVector( direction, - poleDirection.dot( direction ) ).normalize();
		bend.multiplyScalar( Math.sqrt( Math.max( 0, this.a ** 2 - along ** 2 ) ) ).addScaledVector( direction, along );
		first.setFromUnitVectors( this.upper, segment.copy( bend ).normalize() ).multiply( this.rest[ 0 ] );
		second.setFromUnitVectors( this.lower, segment.copy( direction ).multiplyScalar( distance ).sub( bend ).normalize() ).multiply( this.rest[ 1 ] );
		local.multiplyQuaternions( this.parentInverse, first ).toArray( this.joints[ 0 ] );
		local.copy( first ).invert().multiply( second ).toArray( this.joints[ 1 ] );
		local.copy( second ).invert().multiply( endRotation ).toArray( this.joints[ 2 ] );

	}

}

export class FirstPersonBody {

	static async create( scene ) {

		const rig = await loadGLB( ( import.meta.env?.BASE_URL || '/' ) + 'models/characters/joe.glb' );
		rig.meshes = rig.meshes.map( parts => parts.filter( p => rig.materials[ p.material ].name === 'body' ) );
		const skin = await SkinnedModel.create( rig );
		skin.materials[ 0 ].underwaterLighting = 'lite';
		// The eye occupies the head. A headless silhouette would also be distracting on the beach.
		skin.meshes[ 0 ].castShadow = false;
		scene.add( skin.group );
		return new FirstPersonBody( skin );

	}

	constructor( skin ) {

		this.skin = skin;
		this.root = skin.group;
		this.root.visible = false;
		skin.play( 'idle_neutral_01' );
		skin.update( 0 );
		this.sides = [ 'L', 'R' ].map( ( side, index ) => {

			const limb = names => new Limb( skin, names.map( name => side + ' ' + name ) );
			const arm = limb( [ 'UpperArm', 'Forearm', 'Hand' ] );
			const knuckle = skin.nodeWorld( 'Bip01 ' + side + ' Finger2', new Vector3() );
			const sign = index ? -1 : 1;
			const fingerBones = [];
			for ( let digit = 1; digit <= 4; digit ++ ) {

				const axis = new Vector3().crossVectors( knuckle.clone().sub( arm.tip ), new Vector3( -sign, 0, 0 ) ).normalize();
				for ( const [ joint, bend ] of [ [ '', .62 ], [ '1', .89 ], [ '2', .50 ] ] ) {

					const id = skin.gltf.nodes.findIndex( n => n.name === 'Bip01 ' + side + ' Finger' + digit + joint );
					const r = skin.local[ id ].r;
					fingerBones.push( { r, rest: new Quaternion().fromArray( r ), axis: axis.clone().applyQuaternion( worldRotation( skin, id ).invert() ), bend } );

				}

			}
			const fingers = knuckle.sub( arm.tip ).normalize();
			const thumbEdge = skin.nodeWorld( 'Bip01 ' + side + ' Finger1', new Vector3() )
				.sub( skin.nodeWorld( 'Bip01 ' + side + ' Finger4', new Vector3() ) );
			// Lay the thumb alongside the curled index knuckle during a run.
			const thumbName = 'Bip01 ' + side + ' Finger0';
			const thumbIndex = skin.gltf.nodes.findIndex( node => node.name === thumbName );
			const thumbBase = skin.nodeWorld( thumbName, new Vector3() );
			const thumbDir = skin.nodeWorld( thumbName + '2', new Vector3() ).sub( thumbBase ).normalize();
			const tuckDir = skin.nodeWorld( 'Bip01 ' + side + ' Finger1', new Vector3() )
				.addScaledVector( thumbEdge.clone().normalize(), .012 ).sub( thumbBase ).normalize();
			const thumbInverse = worldRotation( skin, thumbIndex ).invert();
			const thumbRest = new Quaternion().fromArray( skin.local[ thumbIndex ].r );
			const thumbTuck = thumbRest.clone().multiply( new Quaternion().setFromUnitVectors(
				thumbDir.applyQuaternion( thumbInverse ), tuckDir.applyQuaternion( thumbInverse ) ) );
			const handOffset = handFrame( new Quaternion(), fingers, thumbEdge ).invert().multiply( arm.rest[ 2 ] );
			return { sign, arm, fingerBones, fingers, handOffset, thumbRest, thumbTuck, thumb: skin.local[ thumbIndex ].r, leg: limb( [ 'Thigh', 'Calf', 'Foot' ] ) };

		} );
		const chestIndex = skin.gltf.nodes.findIndex( node => node.name === 'Bip01 Spine' );
		this.chest = skin.local[ chestIndex ].r;
		this.chestRest = new Quaternion().fromArray( this.chest );
		const chestInverse = worldRotation( skin, chestIndex ).invert();
		this.chestUp = up.clone().applyQuaternion( chestInverse );
		this.chestRight = lateral.clone().applyQuaternion( chestInverse );
		this.speed = this.swimPhase = this.swimEffort = this.grip = 0;
		this.swimTilt = 1.3;

	}

	update( app, dt ) {

		const p = app.player, mode = p.mode, helm = mode === 'boat', swim = mode === 'swim', deck = mode === 'deck';
		const show = app.expedition.active && !app.freeCam && !app.ui?.ui.photoMode && ( !helm || p.camMode === 'first' );
		const reset = !this.root.visible || this.mode !== mode;
		this.root.visible = show;
		if ( !show ) return;
		this.mode = mode;
		const follow = reset ? 1 : 1 - Math.exp( -13 * dt );
		this.speed += ( p.gaitSpeed - this.speed ) * follow;
		const move = swim ? 0 : limit( this.speed / ( deck ? 1.6 : 2.2 ), 0, 1 );
		const run = swim ? 0 : limit( ( this.speed - ( deck ? 1.7 : 3 ) ) / ( deck ? .85 : 2.8 ), 0, 1 );
		const rod = app.game.rod;
		this.grip += ( Number( rod.equipped && rod.rodMesh.visible ) - this.grip ) * follow;
		const torsoRun = run * ( 1 - this.grip );
		const shoulderTurn = Math.cos( p.gaitPhase - .18 ) * ( .040 * move * ( 1 - run ) + .070 * torsoRun ) * (swim || helm ? 0 : 1);
		local.copy( this.chestRest ).multiply( end.setFromAxisAngle( this.chestUp, shoulderTurn ) )
			.multiply( end.setFromAxisAngle( this.chestRight, .14 * torsoRun ) ).toArray( this.chest );
		const compression = run * ( .084 + .023 * Math.sin( 2 * p.gaitPhase ) );
		const crouch = mode === 'walk' && p.crouched ? .53 : 0;
		const airborne = mode === 'walk' ? !p.grounded : deck && !p.deckGrounded;
		// Looking down leans the eyes ahead of the collar, while the planted shoes stay put.
		const lean = swim || helm ? 0 : .23 * limit( ( -p.pitch - .30 ) / .85, 0, 1 );
		const yaw = helm ? p.boat.getYaw() : p.yaw + Math.PI;
		const root = this.root;
		root.quaternion.setFromEuler( rotation.set( 0, yaw, 0 ) );
		if ( deck ) root.quaternion.copy( p.boat.quaternion ).multiply( local.setFromAxisAngle( up, p.deckYaw ) );
		if ( helm ) root.quaternion.copy( p.boat.quaternion );
		if ( swim ) {

			const planarSpeed = Math.hypot( p.velocity.x, p.velocity.z );
			const verticalSpeed = p.floating ? 0 : p.velocity.y;
			const effort = limit( Math.hypot( planarSpeed, verticalSpeed ) / 1.45, 0, 1 );
			this.swimEffort += ( effort - this.swimEffort ) * follow;
			const course = limit( Math.atan2( verticalSpeed, Math.max( .35, planarSpeed ) ), -.50, .50 );
			const tilt = p.floating ? .92 + .40 * this.swimEffort : 1.38 - course * this.swimEffort;
			this.swimTilt += ( tilt - this.swimTilt ) * follow;
			this.swimPhase = ( this.swimPhase + dt * ( 2.05 + 3.8 * this.swimEffort ) ) % cycle;
			root.quaternion.setFromEuler( rotation.set( this.swimTilt, yaw, 0 ) );
			root.position.copy( p.camera.position ).sub( offset.set( 0, 1.60, .12 ).applyQuaternion( root.quaternion ) );

		} else {

			root.position.copy( p.position ).add( offset.set( 0, -.026 - crouch - compression, -.085 - lean ).applyQuaternion( root.quaternion ) );

		}
		inverse.copy( root.quaternion ).invert();
		for ( const side of this.sides ) {

			const { sign, arm, leg, fingers } = side;
			const phase = this.swimPhase + ( sign < 0 ? Math.PI : 0 );
			const kick = Math.sin( this.swimPhase * 3 + ( sign < 0 ? Math.PI : 0 ) );
			const footPhase = p.gaitPhase + ( sign < 0 ? Math.PI : 0 );
			const stride = move * sampleStride( walkForward, footPhase ) * ( 1 - run ) + run * sampleStride( ankleForward, footPhase );
			const footLift = move * Math.max( 0, sampleStride( walkHeight, footPhase ) ) * ( 1 - run ) + run * Math.max( 0, sampleStride( ankleHeight, footPhase ) );
			target.copy( leg.tip );
			target.z += lean + stride * p.gaitForward + ( helm ? .29 : 0 );
			target.x -= stride * p.gaitSide * .78;
			target.y += crouch + compression + footLift + ( airborne ? .12 : 0 ) + ( helm ? .18 : 0 );
			if ( swim ) {

				target.z += .07 + kick * ( .025 + .11 * this.swimEffort );
				target.y += .04 + .065 * Math.max( 0, kick ) * this.swimEffort;

			} else if ( mode === 'walk' && p.grounded ) {

				offset.copy( target ).applyQuaternion( root.quaternion ).add( root.position );
				target.y += limit( p.groundAt( offset.x, offset.z, p.position.y + .25 ) - p.position.y, -.18, .22 );

			}
			end.setFromAxisAngle( lateral, swim ? .88 + .13 * kick : move * sampleStride( walkPitch, footPhase ) * p.gaitForward * ( 1 - run ) + run * sampleStride( anklePitch, footPhase ) ).multiply( leg.rest[ 2 ] );
			leg.place( target, pole.set( sign * .05, .02, 1 ), end );

			const drive = -Math.cos( footPhase - .14 ) * move * p.gaitForward;
			const upperAngle = -.09 + .36 * drive;
			const foreAngle = upperAngle + .34 + .09 * drive;
			pole.set( sign * .10, -Math.cos( upperAngle ), Math.sin( upperAngle ) ).normalize();
			finger.set( -sign * .05, -Math.cos( foreAngle ), Math.sin( foreAngle ) ).normalize();
			target.copy( arm.start ).addScaledVector( pole, arm.a ).addScaledVector( finger, arm.b );
			target.z += lean;
			handFrame( end, finger, offset.set( 0, 0, 1 ) ).multiply( side.handOffset );
			if ( swim ) {

				const effort = this.swimEffort;
				const scull = Math.cos( phase ) * .075 * ( 1 - effort );
				target.copy( arm.start );
				target.x += sign * ( .21 + scull + ( sampleStride( swimSpread, phase ) - .21 ) * effort );
				target.y += .10 + ( sampleStride( swimReach, phase ) - .10 ) * effort;
				target.z += .225 + ( sampleStride( swimDepth, phase ) - .225 ) * effort;
				pole.set( sign * .58, -.28, .42 );
				const pull = Math.max( 0, Math.sin( phase ) ) * effort;
				finger.set( -sign * .14, .91 - .56 * pull, .22 + .65 * pull ).normalize();
				handFrame( end, finger, offset.set( -sign, .12, -.12 ) ).multiply( side.handOffset );

			}
			if ( helm ) {

				p.boat.model.wheelPivot.localToWorld( target.set( sign * .18, .077, -.065 ) );
				target.sub( root.position ).applyQuaternion( inverse );

			}
			if ( helm ) {
				pole.set( sign * .55, -.9, -.28 );
				finger.set( -sign * .22, -.22, .96 ).normalize();
				end.setFromUnitVectors( fingers, finger ).multiply( arm.rest[ 2 ] );
			}
			const armRun = sign < 0 ? torsoRun : run;
			if ( armRun > 0 ) {

				// Swing from the shoulder. The trailing elbow opens; it folds on the return.
				const drive = -Math.cos( footPhase - .16 );
				const upper = .18 + .85 * drive;
				const fore = upper + 1.43 + .08 * drive - .14 * Math.sin( footPhase );
				runElbow.set( sign * .105, -Math.cos( upper ), Math.sin( upper ) ).normalize();
				runWrist.copy( arm.start ).addScaledVector( runElbow, arm.a );
				finger.set( -sign * ( .08 + .055 * drive ), -Math.cos( fore ), Math.sin( fore ) ).normalize();
				runWrist.addScaledVector( finger, arm.b );
				runWrist.y -= lean * .52;
				target.lerp( runWrist, armRun );
				pole.lerp( runElbow, armRun );
				handFrame( runHand, finger, offset.set( -sign * .75, .85, .26 ) ).multiply( side.handOffset );
				end.slerp( runHand, armRun );

			}
			if ( sign < 0 && this.grip > .001 ) {

				offset.copy( rod.pose.hand ).add( finger.set( .036, -.045, .067 ) )
					.applyQuaternion( p.camera.quaternion ).add( p.camera.position ).sub( root.position ).applyQuaternion( inverse );
				target.lerp( offset, this.grip );

			}
			arm.place( target, pole, end );
			local.slerpQuaternions( side.thumbRest, side.thumbTuck, armRun ).toArray( side.thumb );
			const curl = swim ? .04 : Math.max( .16 + .89 * run, helm ? .8 : 0, sign < 0 ? this.grip : 0 );
			for ( const joint of side.fingerBones ) {

				local.setFromAxisAngle( joint.axis, joint.bend * curl ).premultiply( joint.rest ).toArray( joint.r );

			}

		}
		this.skin.applyLocalPose( reset );

	}

}
