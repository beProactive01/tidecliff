import { Matrix4, Quaternion, Vector3 } from '../engine/index.js';

const direction = new Vector3(), bend = new Vector3(), segment = new Vector3();
const first = new Quaternion(), second = new Quaternion(), local = new Quaternion();
const limit = ( x, low, high ) => Math.min( high, Math.max( low, x ) );

export function worldRotation( skin, index ) {

	const matrix = new Matrix4().fromArray( skin.world, index * 16 );
	return new Quaternion().setFromRotationMatrix( new Matrix4().extractRotation( matrix ) ).normalize();

}

// Solve a shoulder/elbow or hip/knee triangle relative to its original, fully skinned pose.
export class Limb {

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
