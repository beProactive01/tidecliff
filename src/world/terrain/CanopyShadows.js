import { DataUtils, Vector3 } from '../../engine/index.js';

export const CANOPY_SHADOW_SIZE = 1024;
const HALF_COVERAGE = Uint16Array.from( { length: 256 }, ( _, i ) => DataUtils.toHalfFloat( i / 255 ) );

// Keep tree shade independent of the camera and of the impostor selected for a draw.
export class CanopyShadows {

	constructor( terrain, vegetation, atlas ) {

		this.terrain = terrain;
		this.atlas = atlas;
		this.texelsPerMeter = CANOPY_SHADOW_SIZE / terrain.size;
		this.groups = [
			{ records: vegetation.records.trees, type: vegetation.canopy, radius: 5.2, center: 0.65, depth: 0.29 },
			{ records: vegetation.records.palms, type: vegetation.palms, radius: 4.0, center: 0.93, depth: 0.13 },
		];
		this.data = new Uint16Array( CANOPY_SHADOW_SIZE ** 2 * 4 );
		this.lastLight = new Vector3();
		this.revision = - 1;

	}

	update( light ) {

		const revision = this.groups[ 0 ].type.hiddenRevision + this.groups[ 1 ].type.hiddenRevision;
		if ( this.revision === revision && this.lastLight.angleTo( light ) < 0.042 ) return false;
		const start = performance.now();
		this.revision = revision;
		this.lastLight.copy( light );
		this.data.fill( 0 );

		const horizontal = Math.hypot( light.x, light.z );
		const ux = horizontal ? light.x / horizontal : 1;
		const uz = horizontal ? light.z / horizontal : 0;
		const stretch = horizontal / Math.max( light.y, 0.16 );
		const daylight = Math.min( 1, Math.max( 0, ( light.y - 0.03 ) / 0.13 ) );

		for ( const { records, type, radius, center, depth } of this.groups ) for ( let i = 0; i < records.length; i ++ ) {

			if ( type.inst.hidden.has( i ) ) continue;
			const p = records[ i ];
			const crown = radius * p.s;
			const altitude = p.H * center;
			const first = altitude * stretch;
			// Project onto the actual slope: uphill receivers intercept an earlier part of the ray.
			const ground = this.terrain.heightAt( p.x - ux * first, p.z - uz * first );
			const run = Math.min( 86, altitude * stretch + Math.max( - altitude * 0.7, Math.min( altitude, p.y - ground ) ) * stretch * 0.68 );
			if ( daylight > 0 ) {

				const projectedDepth = p.H * depth * Math.min( stretch, 2.5 );
				const length = Math.sqrt( crown * crown + projectedDepth * projectedDepth );
				this.stamp( p.x - ux * run, p.z - uz * run, ux, uz, length, crown, 0, daylight * 0.94 );

			}
			this.stamp( p.x, p.z, 1, 0, crown * 0.75, crown * 0.75, 1, 0.62 );

		}

		this.atlas.upload( this.data, { width: CANOPY_SHADOW_SIZE, height: CANOPY_SHADOW_SIZE } );
		this.lastBakeMs = performance.now() - start;
		return true;

	}

	stamp( x, z, ux, uz, length, radius, channel, opacity ) {

		const n = CANOPY_SHADOW_SIZE, scale = this.texelsPerMeter;
		const cx = ( x - this.terrain.origin ) * scale - 0.5;
		const cz = ( z - this.terrain.origin ) * scale - 0.5;
		const l = length * scale + 0.48, r = radius * scale + 0.48;
		const reachX = Math.sqrt( ( ux * l ) ** 2 + ( uz * r ) ** 2 );
		const reachZ = Math.sqrt( ( uz * l ) ** 2 + ( ux * r ) ** 2 );
		const x0 = Math.max( 0, Math.ceil( cx - reachX ) ), x1 = Math.min( n - 1, Math.floor( cx + reachX ) );
		const z0 = Math.max( 0, Math.ceil( cz - reachZ ) ), z1 = Math.min( n - 1, Math.floor( cz + reachZ ) );
		for ( let j = z0; j <= z1; j ++ ) {

			for ( let i = x0; i <= x1; i ++ ) {

				const dx = i - cx, dz = j - cz;
				const a = ( dx * ux + dz * uz ) / l, b = ( dz * ux - dx * uz ) / r;
				const edge = Math.min( 1, Math.max( 0, ( 1 - a * a - b * b ) * 1.55 ) );
				const value = HALF_COVERAGE[ Math.round( 255 * opacity * edge * edge * ( 3 - 2 * edge ) ) ];
				const offset = ( j * n + i ) * 4 + channel;
				if ( value > this.data[ offset ] ) this.data[ offset ] = value;

			}

		}

	}

}
