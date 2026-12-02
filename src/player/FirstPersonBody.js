import { Euler, Matrix4, Quaternion, Vector3 } from '../engine/index.js';
import { loadGLB } from '../engine/loaders/GLTF.js';
import { SkinnedModel } from '../engine/render/Skinning.js';
import { Limb, worldRotation } from './BodyIK.js';
import { equippedWeapon } from '../expedition/Weapons.js';
import { loadWeaponFinish } from './WeaponFinish.js';
import { HeldWeapon } from './HeldWeapon.js';
import { bindGripHand, gripCenter, gripCurl, gripThumb, weaponHandAxes } from './GripPose.js';

const up = new Vector3( 0, 1, 0 ), lateral = new Vector3( 1, 0, 0 );
const local = new Quaternion();
const target = new Vector3(), pole = new Vector3(), finger = new Vector3(), offset = new Vector3();
const end = new Quaternion(), inverse = new Quaternion(), rotation = new Euler( 0, 0, 0, 'YXZ' );
const limit = ( x, low, high ) => Math.min( high, Math.max( low, x ) );

const runWrist = new Vector3(), runElbow = new Vector3(), runHand = new Quaternion();
const radial = new Vector3(), normal = new Vector3(), handBasis = new Matrix4();
const cycle = Math.PI * 2;
const palmBias = new Vector3(), jointPosition = new Vector3(), reachDelta = new Vector3();
const cameraInverse = new Quaternion(), gripRotation = new Quaternion();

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

export class FirstPersonBody {

	static async create( scene ) {

		const [ rig ] = await Promise.all( [
			loadGLB( ( import.meta.env?.BASE_URL || '/' ) + 'models/characters/joe.glb' ),
			loadWeaponFinish(),
		] );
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
					fingerBones.push( { r, digit, rest: new Quaternion().fromArray( r ), axis: axis.clone().applyQuaternion( worldRotation( skin, id ).invert() ), bend } );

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
			return { sign, arm, ...bindGripHand( skin, side ), fingerBones, fingers, handOffset, thumbRest, thumbTuck, thumb: skin.local[ thumbIndex ].r, leg: limb( [ 'Thigh', 'Calf', 'Foot' ] ) };

		} );
		const chestIndex = skin.gltf.nodes.findIndex( node => node.name === 'Bip01 Spine' );
		this.chest = skin.local[ chestIndex ].r;
		this.chestRest = new Quaternion().fromArray( this.chest );
		const chestInverse = worldRotation( skin, chestIndex ).invert();
		this.chestUp = up.clone().applyQuaternion( chestInverse );
		this.chestRight = lateral.clone().applyQuaternion( chestInverse );
		this.speed = this.swimPhase = this.swimEffort = this.grip = 0;
		this.swimTilt = 1.3;
		this.weapon = new HeldWeapon( this.root );

	}

	update( app, dt ) {

		const p = app.player, mode = p.mode, helm = mode === 'boat', swim = mode === 'swim', deck = mode === 'deck';
		const show = app.expedition.active && !app.freeCam && !app.ui?.ui.photoMode && ( !helm || p.camMode === 'first' );
		const reset = !this.root.visible || this.mode !== mode;
		this.root.visible = show;
		if ( !show ) {
			if ( this.weapon.flying ) this.weapon.flying.visible = false;
			if ( this.weapon.line ) this.weapon.line.visible = false;
			this.weapon.lastShot = app.expedition.encounter?.pose?.shot ?? 0;
			return;
		}
		this.mode = mode;
		const follow = reset ? 1 : 1 - Math.exp( -13 * dt );
		this.speed += ( p.gaitSpeed - this.speed ) * follow;
		const move = swim ? 0 : limit( this.speed / ( deck ? 1.6 : 2.2 ), 0, 1 );
		const run = swim ? 0 : limit( ( this.speed - ( deck ? 1.7 : 3 ) ) / ( deck ? .85 : 2.8 ), 0, 1 );
		const rod = app.game.rod;
		const g = app.expedition, encounter = g.encounter, action = encounter?.pose || {};
		const occupied = helm || rod.equipped || !!g.plan || !!g.harvest?.swing || !!g.book?.tab || g.state?.detention?.phase === 'held';
		const equipped = !occupied && g.state ? equippedWeapon( g.state ) : null;
		const id = occupied ? null : ( action.swing > 0 ? action.weapon : equipped?.id );
		const combat = !occupied && ( !!id || !!encounter?.target?.canFight || action.swing > 0 );
		const { swing = 0, guard = 0 } = action;
		this.weapon.prepare( id, action, p, ( g.state?.bag?.arrow || 0 ) > 0, equipped?.cooldown );
		this.combatBlend = ( this.combatBlend || 0 ) + ( Number( combat ) - ( this.combatBlend || 0 ) ) * follow;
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
			const tilt = id ? .66 + .15 * this.swimEffort : ( p.floating ? .92 + .40 * this.swimEffort : 1.38 - course * this.swimEffort );
			this.swimTilt += ( tilt - this.swimTilt ) * follow;
			this.swimPhase = ( this.swimPhase + dt * ( 2.05 + 3.8 * this.swimEffort ) ) % cycle;
			root.quaternion.setFromEuler( rotation.set( this.swimTilt, yaw, 0 ) );
			root.position.copy( p.camera.position ).sub( offset.set( 0, id ? 1.70 : 1.60, id ? .23 : .12 ).applyQuaternion( root.quaternion ) );
			if ( id ) root.position.add( offset.set( 0, -.23, -.45 ).applyQuaternion( p.camera.quaternion ) );

		} else {

			root.position.copy( p.position ).add( offset.set( 0, -.026 - crouch - compression, -.085 - lean ).applyQuaternion( root.quaternion ) );

		}
		inverse.copy( root.quaternion ).invert();
		if ( id ) {
			cameraInverse.copy( p.camera.quaternion ).invert();
			gripRotation.copy( inverse ).multiply( p.camera.quaternion ).multiply( this.weapon.orientation );
			// Fit the entire weapon between the shoulders before either arm is solved.
			// Independently clamping the forward wrist leaves a visible gap at the fore-end.
			for ( let pass = 0; pass < 3; pass++ ) {
				for ( const side of this.sides ) {
					const primary = side.sign < 0 ? !this.weapon.leftGrip : this.weapon.leftGrip;
					if ( !primary && !this.weapon.twoHands ) continue;
					const anchor = primary ? this.weapon.grip : this.weapon.support;
					gripCenter( this.skin, side, palmBias, id === 'bow' && !primary )
						.sub( jointPosition.fromArray( this.skin.world, side.wrist * 16 + 12 ) );
					jointPosition.copy( side.arm.start ).add( palmBias ).applyQuaternion( root.quaternion )
						.add( root.position ).sub( p.camera.position ).applyQuaternion( cameraInverse );
					reachDelta.subVectors( anchor, jointPosition );
					const distance = reachDelta.length(), reach = side.arm.a + side.arm.b - .028;
					if ( distance > reach ) {
						reachDelta.multiplyScalar( ( reach - distance ) / distance );
						this.weapon.grip.add( reachDelta );
						this.weapon.support.add( reachDelta );
					}
				}
			}
		}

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
			const primary = sign < 0 ? !this.weapon.leftGrip : this.weapon.leftGrip;
			const holding = id && ( primary || this.weapon.twoHands );
			const stance = occupied ? 0 : this.combatBlend * ( id && !holding ? guard : 1 );
			if ( holding ) {
				const wrist = primary ? this.weapon.grip : this.weapon.support;
				runWrist.copy( wrist ).applyQuaternion( p.camera.quaternion ).add( p.camera.position ).sub( root.position ).applyQuaternion( inverse );
				gripCenter( this.skin, side, palmBias, id === 'bow' && !primary ).sub( jointPosition.fromArray( this.skin.world, side.wrist * 16 + 12 ) );
				runWrist.sub( palmBias );
				target.lerp( runWrist, stance );
				runElbow.set( -sign*.62, -.82, .12 );
				if ( id === 'bow' && !primary ) runElbow.set( 1.18, -1.10, .05 );
				runElbow.applyQuaternion( p.camera.quaternion ).applyQuaternion( inverse );
				pole.lerp( runElbow, stance );
				weaponHandAxes( id, primary, finger, offset, true );
				finger.applyQuaternion( gripRotation );
				offset.applyQuaternion( gripRotation );
				handFrame( runHand, finger, offset ).multiply( side.handOffset );
				end.slerp( runHand, stance );
			} else if ( stance > .005 ) {
				const retract=swing>0&&swing<.075?Math.sin(swing/.075*Math.PI*.5):0;
				const extend=swing>.075&&swing<.43?Math.sin(Math.PI*limit((swing-.075)/.355,0,1))**.62:0;
				const activeHand=sign<0;
				const thrust = activeHand ? extend : 0;
				runWrist.set(sign*(.235-thrust*.13+retract*.04),1.30+guard*.20+limit(p.pitch,-.55,.45)*.37+thrust*.06,
					.37+thrust*.31-(activeHand?retract*.17:0)-guard*.08);
				if(swim){
					runWrist.set(-sign*.27,-.29,-.46-thrust*.31).applyQuaternion(p.camera.quaternion)
						.add(p.camera.position).sub(root.position).applyQuaternion(inverse);
				}
				target.lerp(runWrist,stance);
				pole.lerp(runElbow.set(sign*.65,-.58,.12),stance);
				finger.set(-sign*.28,.70-extend*.52,.71+extend*.32).normalize();
				handFrame(runHand,finger,offset.set(-sign*.92,.22,.16)).multiply(side.handOffset);
				end.slerp(runHand,stance);
			}
			arm.place( target, pole, end );
			local.slerpQuaternions( side.thumbRest, side.thumbTuck, ( holding ? gripThumb( id, primary ) * stance : Math.max( armRun, stance ) ) ).toArray( side.thumb );
			const curl = Math.max(stance,swim ? .04 : Math.max( .16 + .89 * run, helm ? .8 : 0, sign < 0 ? this.grip : 0 ));
			for ( const joint of side.fingerBones ) {

				local.setFromAxisAngle( joint.axis, joint.bend * curl * ( holding ? gripCurl( id, primary, joint.digit ) : 1 ) ).premultiply( joint.rest ).toArray( joint.r );

			}

		}
		this.skin.applyLocalPose( reset );
		const hand = this.sides[ this.weapon.leftGrip ? 0 : 1 ];
		gripCenter( this.skin, hand, offset );
		this.weapon.update( p.camera, offset, inverse, action, dt );

	}

}
