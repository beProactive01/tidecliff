import { Euler, Quaternion, Vector3 } from '../engine/index.js';
import { bowNockDepth, createHarpoonLine, createProjectileModel, createWeaponModel, setWeaponDraw } from './WeaponModels.js';

const worldRotation = new Quaternion();
const rotation = new Euler(), forward = new Vector3( 0, 0, -1 ), up = new Vector3( 0, 1, 0 );
const aim = new Vector3(), travel = new Vector3(), muzzle = new Vector3(), tail = new Vector3();
const saturate = x => Math.max( 0, Math.min( 1, x ) );

// Hand targets are in camera space. The prop is attached to the solved palm after IK.
export class HeldWeapon {
	constructor( bodyRoot ) {
		this.root = bodyRoot;
		this.models = new Map();
		this.bolts = new Map();
		this.grip = new Vector3();
		this.support = new Vector3();
		this.orientation = new Quaternion();
		this.from = new Vector3();
		this.to = new Vector3();
		this.lastShot = 0;
	}

	prepare( id, action, player, ammo, reloadTime ) {
		if ( this.model ) this.model.visible = false;
		this.id = id;
		this.model = null;
		if ( !id ) { this.lastShot = action.shot ?? 0; return; }
		if ( !this.models.has( id ) ) {
			const model = createWeaponModel( id, true );
			if ( id === 'bow' ) model.scale.setScalar( .69 );
			this.models.set( id, model );
			this.root.add( model );
		}
		const model = this.model = this.models.get( id );
		model.visible = true;
		this.reloadTime = reloadTime || 1;
		const recovery = ( action.cooldown ?? 0 ) / this.reloadTime;
		const t = action.swing > 0 ? saturate( action.swing / ( action.duration || .52 ) ) : 0;
		const reach = Math.sin( Math.PI * saturate( t / .59 ) );
		const guard = action.guard ?? 0;
		const bob = Math.sin( player.gaitPhase ) * Math.min( .012, ( player.gaitSpeed || 0 ) * .003 );
		this.leftGrip = id === 'bow';
		this.twoHands = this.leftGrip || id === 'spear' || id === 'speargun';
		const grip = this.grip;
		if ( id === 'club' || id === 'stone_sword' ) {
			// The club drops over the shoulder. The shorter stone blade cuts across the view.
			const sweep = id === 'stone_sword';
			const windup = Math.sin( Math.PI * saturate( t / .19 ) );
			const strike = Math.sin( Math.PI * saturate( ( t - .16 ) / .73 ) );
			grip.set( .20 + windup*.045 - strike*( sweep ? .25 : .13 ), -.16 + windup*.075 + guard*.10, -.42 - strike*.14 );
			rotation.set( -.64 + windup*.48 - strike*( sweep ? .56 : 1.07 ) - guard*.20,
				-.13 + strike*.37, -.15 - windup*.40 + strike*( sweep ? 1.28 : .58 ) + guard*.93, 'YXZ' );
		} else if ( id === 'spear' ) {
			grip.set( .14 - reach*.07, -.065 + guard*.09, -.35 - reach*.16 );
			rotation.set( -1.36 - reach*.12, .46 + guard*.20, -.04 + guard*.60, 'YXZ' );
		} else if ( id === 'bow' ) {
			const recoil = Math.sin( Math.PI * saturate( t / .22 ) );
			grip.set( -.075, -.15 - recoil*.035, -.56 + recoil*.04 );
			rotation.set( -.14 + recoil*.14, .71, -.32 + recoil*.09, 'YXZ' );
			const draw = ammo ? saturate( ( .68 - recovery ) / .63 ) : 0;
			setWeaponDraw( model, draw, ammo && recovery < .70 );
			this.support.set( .013, .045, bowNockDepth( draw ) ).multiplyScalar( model.scale.x );
		} else {
			const recoil = Math.sin( Math.PI * saturate( t / .24 ) );
			grip.set( .145, -.145 + recoil*.035, -.39 + recoil*.065 );
			rotation.set( .11 + recoil*.17, .22 - recoil*.025, -.045, 'YXZ' );
			setWeaponDraw( model, 0, recovery < .12 );
			this.support.set( -.015, .035, -.165 );
		}
		grip.y += bob;
		this.orientation.setFromEuler( rotation );
		if ( id === 'spear' ) this.support.set( -.016, .215, 0 );
		if ( this.twoHands ) this.support.applyQuaternion( this.orientation ).add( grip );
	}

	update( camera, wrist, inverseRoot, action, dt ) {
		const model = this.model;
		if ( model ) {
			model.position.copy( wrist );
			model.quaternion.copy( inverseRoot ).multiply( camera.quaternion ).multiply( this.orientation );
		}
		const shot = action.shot ?? 0;
		if ( model?.userData.projectile && shot !== this.lastShot && shot > 0 ) {
			let bolt = this.bolts.get( this.id );
			if ( !bolt ) {
				bolt = createProjectileModel( this.id );
				this.root.parent.add( bolt );
				this.bolts.set( this.id, bolt );
			}
			if ( this.flying ) this.flying.visible = false;
			this.flying = bolt;
			this.retrieving = this.id === 'speargun';
			if ( this.retrieving && !this.line ) {
				this.line = createHarpoonLine();
				this.root.parent.add( this.line );
			}
			model.userData.projectile.localToWorld( this.from.set( 0, 0, 0 ) );
			this.to.copy( forward ).applyQuaternion( camera.quaternion ).multiplyScalar( action.shotDistance ?? 5 ).add( camera.position );
			travel.subVectors( this.to, this.from );
			this.flightTime = travel.length() / ( this.id === 'bow' ? 35 : 21 );
			this.age = 0;
			this.returnTime = this.reloadTime * .88;
			bolt.visible = travel.dot( aim.copy( forward ).applyQuaternion( camera.quaternion ) ) > 0;
			bolt.quaternion.setFromUnitVectors( forward, travel.normalize() );
		}
		this.lastShot = shot;
		if ( this.line ) this.line.visible = false;
		if ( !this.flying?.visible ) return;
		const progress = this.age / Math.max( this.flightTime, .001 );
		const bolt = this.flying;
		bolt.position.lerpVectors( this.from, this.to, saturate( progress ) );
		if ( this.retrieving && this.id === 'speargun' ) {
			// The line stays at the struck point, then draws the shaft back to the moving muzzle.
			model.localToWorld( muzzle.set( 0, .10, -.57 ) );
			const start = Math.max( this.flightTime, this.returnTime * .4 );
			const pull = saturate( ( this.age - start ) / Math.max( this.returnTime - start, .01 ) );
			if ( pull > 0 ) {
				const ease = pull * pull * ( 3 - 2 * pull );
				model.userData.projectile.localToWorld( aim.set( 0, 0, 0 ) );
				bolt.position.lerpVectors( this.to, aim, ease );
				bolt.quaternion.slerp( model.getWorldQuaternion( worldRotation ), ease );
			}
			bolt.localToWorld( tail.set( 0, 0, .12 ) );
			travel.subVectors( tail, muzzle );
			this.line.position.copy( muzzle ).lerp( tail, .5 );
			this.line.scale.y = travel.length();
			this.line.quaternion.setFromUnitVectors( up, travel.normalize() );
			this.line.visible = this.line.scale.y > .08 && this.age < this.returnTime;
			bolt.visible = this.age < this.returnTime;
		} else {
			bolt.visible = progress < 1;
		}
		this.age += dt;
	}
}
