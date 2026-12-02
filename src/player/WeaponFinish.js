import { Texture } from '../engine/gpu/Texture.js';
import { generateMipmaps } from '../engine/gpu/Mipmaps.js';
import { decodeImage } from '../engine/loaders/GLTF.js';
import { LAYER } from '../game/StallKit.js';
import { standard } from '../materials/Materials.js';
import { decodePNG } from '../world/marine/WhaleTextures.js';

const folder = ( import.meta.env?.BASE_URL || '/' ) + 'textures/weapons/';
const layers = 5;

// The scanned colour is already painted. Vertex colours distinguish individual
// timbers, cord and dyes relative to their original, linear-space palette.
export const weaponMaterial = standard( {
	name: 'Saltwater field equipment', vertexColors: true, underwaterLighting: 'lite',
	attributes: { aLayer: 'f32', aUV2: 'vec2f' },
	varyings: { vFinish: 'vec4f', vFinishTint: 'vec3f' },
	vertex: /* wgsl */`
	var layer = -1.0;
	var relief = 0.0;
	var rough = 0.72;
	var metal = 0.0;
	var reference = vec3f( 1.0 );
	switch i32( round( v.aLayer ) ) {
		case ${LAYER.DRIFTWOOD}: {
			let polish = clamp( v.aUV2.x, 0.0, 1.0 );
			layer = 0.0;
			relief = 0.32 * mix( 1.14, 0.53, polish );
			rough = mix( 0.73, 0.62, polish );
			reference = vec3f( 0.34, 0.19, 0.075 );
		}
		case ${LAYER.FLINT}:     { layer = 1.0; relief = 0.39; rough = 0.55; reference = vec3f( 0.18, 0.23, 0.25 ); }
		case ${LAYER.ROPE}:      { layer = 2.0; relief = 0.56; rough = 0.86; reference = vec3f( 0.53, 0.40, 0.21 ); }
		case ${LAYER.PAINTED}:   { layer = 3.0; relief = 0.72; rough = 0.52; reference = vec3f( 0.036, 0.22, 0.20 ); }
		case ${LAYER.FLOAT}:     { layer = 4.0; relief = 0.62; rough = 0.77; }
		case ${LAYER.TIN}:       { layer = 3.0; relief = 0.50; rough = 0.42; metal = 0.76; }
		default: {}
	}
	o.vFinish = vec4f( layer, relief, rough, metal );
	o.vFinishTint = mix( vec3f( 1.0 ), clamp( v.color.rgb / reference, vec3f( 0.42 ), vec3f( 2.1 ) ), 0.56 );
`,
	surface: /* wgsl */`
	let finish = in.vs.vFinish;
	s.roughness = finish.z;
	s.metalness = finish.w;
#if WEAPON_FINISH_MAPS
	// Raster rows are top-first. Keep the normal frame in the authored +V direction.
	let uv = in.uv * vec2f( 1.0, -1.0 );
	let dx = dpdx( uv );
	let dy = dpdy( uv );
	var tn = vec3f( 0.0, 0.0, 1.0 );
	if ( finish.x > -0.5 ) {
		let slice = i32( round( finish.x ) );
		let albedo = textureSampleGrad( weaponColor, smpAnisoRepeat, uv, slice, dx, dy ).rgb;
		// Fibre highlights are narrower than the dyed stripes and stone colour.
		// Filter the relief footprint by at most one extra mip, leaving albedo sharp.
		let reliefFootprint = select( 1.28, 1.85, slice <= 2 );
		let detail = textureSampleGrad( weaponSurface, smpAnisoRepeat, uv, slice, dx * reliefFootprint, dy * reliefFootprint );
		let mapN = detail.rgb * 2.0 - 1.0;
		tn = vec3f( mapN.xy * finish.y, max( mapN.z, 0.05 ) );
		s.albedo = albedo * in.vs.vFinishTint;
		var rough = detail.a;
		if ( slice == 0 ) {
			rough = clamp( rough + finish.z - 0.70, 0.48, 0.94 );
		} else if ( slice == 1 ) {
			rough = max( 0.42, 0.30 + 0.53 * rough );
		} else if ( slice == 3 ) {
			let value = max( albedo.r, max( albedo.g, albedo.b ) );
			let chroma = ( value - min( albedo.r, min( albedo.g, albedo.b ) ) ) / max( value, 0.001 );
			let neutral = 1.0 - smoothstep( 0.16, 0.48, chroma );
			let salt = neutral * smoothstep( 0.55, 0.81, rough );
			if ( finish.w > 0.5 ) {
				let luminance = dot( albedo, vec3f( 0.2126, 0.7152, 0.0722 ) );
				s.albedo = in.color.rgb * clamp( ( luminance + 0.08 ) / 0.22, 0.52, 1.85 );
				s.metalness = mix( finish.w, 0.08, salt );
				rough = clamp( 0.23 + rough * 0.41 + salt * 0.20, 0.25, 0.81 );
			} else {
				s.albedo = mix( s.albedo, albedo, neutral );
				s.metalness = neutral * ( 1.0 - salt ) * 0.65;
			}
		} else if ( slice == 4 ) {
			let luminance = dot( albedo, vec3f( 0.2126, 0.7152, 0.0722 ) );
			s.albedo = max( in.color.rgb * 0.42, vec3f( 0.015 ) ) * clamp( ( luminance + 0.018 ) / 0.057, 0.55, 1.65 );
		}
		// Mip-filtered normals lose length where surface detail falls below a pixel.
		let variance = max( 0.0, 1.0 - length( mapN ) ) * finish.y * finish.y;
		s.roughness = clamp( sqrt( rough * rough + variance ), 0.20, 0.98 );
	}
	s.normal = perturbNormalByMap( in.P, in.N, in.uv, tn );
#endif
`,
} );

async function bytes( name ) {
	const url = folder + name;
	if ( globalThis.__assetFile ) return new Uint8Array( await globalThis.__assetFile( url ) );
	const response = await fetch( url );
	if ( !response.ok ) throw new Error( name + ' (' + response.status + ')' );
	return new Uint8Array( await response.arrayBuffer() );
}

function textureArray( label, image, format ) {
	const texture = new Texture( {
		label, width: image.width, height: image.width, depth: layers,
		dimension: '2d-array', format, mips: true, data: image.data,
	} );
	generateMipmaps( texture );
	return texture;
}

let loading;
export function loadWeaponFinish() {
	if ( loading ) return loading;
	loading = Promise.all( [
		bytes( 'finish-color.webp' ).then( data => decodeImage( data, 'image/webp' ) ),
		bytes( 'finish-surface.png' ).then( data => decodePNG( data.buffer ) ),
	] ).then( ( [ color, surface ] ) => {
		if ( color.width !== surface.width || color.height !== surface.height || color.height !== layers * color.width ) {
			throw new Error( 'expected five same-sized square material tiles in both strips' );
		}
		const albedo = textureArray( 'Weapon colour', color, 'rgba8unorm-srgb' );
		const normalRoughness = textureArray( 'Weapon normals and roughness', surface, 'rgba8unorm' );
		weaponMaterial.bindings.weaponColor = { texture: albedo };
		weaponMaterial.bindings.weaponSurface = { texture: normalRoughness };
		weaponMaterial.setDefine( 'WEAPON_FINISH_MAPS', 1 );
		return weaponMaterial;
	} ).catch( error => {
		loading = null;
		console.warn( 'Weapon surface maps unavailable, using vertex colours.', error );
		return weaponMaterial;
	} );
	return loading;
}
