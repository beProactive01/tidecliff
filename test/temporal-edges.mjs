// Measure the actual TAA resolve against area coverage of slanted silhouettes
// and narrow rails, at the expedition's native, balanced and low render scales.
import './headless.mjs';
import assert from 'node:assert/strict';
import * as E from '../src/engine/index.js';
import { GPU, RenderTarget } from '../src/engine/webgpu.js';
import { FrameUniforms, setFrameCamera } from '../src/engine/render/Frame.js';
import { Material } from '../src/engine/render/Material.js';
import { SunShadows } from '../src/engine/render/Shadows.js';
import { MeshRenderer } from '../src/engine/render/MeshRenderer.js';
import { readTexture } from '../src/engine/gpu/Readback.js';
import { fromHalfFloat } from '../src/engine/math/DataUtils.js';
import { TemporalUpscale } from '../src/post/TemporalUpscale.js';

await GPU.init( { headless: true } );
GPU.device.pushErrorScope( 'validation' );
const W = 112, H = 96, fov = 40, z = 2;
const unit = 2 * z * Math.tan( fov * Math.PI / 360 ) / H;
const slopes = [ .32, -.72, 1.31 ], band = H / slopes.length;
const scene = new E.Scene(), camera = new E.PerspectiveCamera( fov, W / H, .1, 100 );
const pos = [], idx = [];
const edge = ( b, y ) => 52.21 + slopes[ b ] * ( y - ( b + .5 ) * band );
function quad( x0, x1, x2, x3, y0, y1 ) {
	const i = pos.length / 3;
	for ( const [ x, y ] of [ [ x0, y0 ], [ x1, y0 ], [ x2, y1 ], [ x3, y1 ] ] ) pos.push( ( x - W / 2 ) * unit, ( H / 2 - y ) * unit, 0 );
	idx.push( i, i + 2, i + 1, i, i + 3, i + 2 );
}
for ( let b = 0; b < slopes.length; b++ ) {
	const y0 = b * band, y1 = ( b + 1 ) * band, x0 = edge( b, y0 ), x1 = edge( b, y1 );
	quad( -W, x0, x1, -W, y0, y1 );
	quad( x0 + 12, x0 + 13.1, x1 + 13.1, x1 + 12, y0, y1 );
}
const geo = new E.BufferGeometry();
geo.setAttribute( 'position', new E.Float32BufferAttribute( pos, 3 ) );
geo.setIndex( idx ); geo.computeVertexNormals();
const foreground = new E.Mesh( geo, new Material( { lit: false, color: 0xffffff, side: 'double' } ) );
scene.add( foreground );
const bg = new E.Mesh( new E.PlaneGeometry( 20, 20 ), new Material( { lit: false, color: 0 } ) );
bg.position.z = -2; scene.add( bg ); scene.updateMatrixWorld();
const renderer = new MeshRenderer();
new SunShadows( { size: 32, splits: [ 4 ] } );
const prevVP = new E.Matrix4(), prevPos = new E.Vector3();
function reference( b, x, y, shift ) {
	// Integrate exact horizontal coverage over 32 vertical subpixel rows.
	let sum = 0;
	for ( let j = 0; j < 32; j++ ) {
		const d = edge( b, y + ( j + .5 ) / 32 ) - x - shift;
		const clamp = v => Math.max( 0, Math.min( 1, v ) );
		sum += clamp( d ) + clamp( d + 13.1 ) - clamp( d + 12 );
	}
	return sum / 32;
}
async function measure( scale, speed ) {
	const iw = Math.round( W * scale ), ih = Math.round( H * scale );
	const rt = new RenderTarget( iw, ih, { colors: [ 'rgba16float', 'rgba16float', 'rgba8unorm' ], depth: 'depth32float' } );
	const taa = new TemporalUpscale( () => rt.texture, rt.depthTexture, rt.textures[ 1 ], camera, rt.textures[ 2 ] );
	taa.setSize( W, H );
	foreground.position.x = 0;
	foreground.visible = true;
	let err = 0, residual = 0, count = 0, pairs = 0, maxTrail = 0, revealPeak = 0, removedPeak = 0;
	const previous = new Map();
	for ( let f = 0; f < 56; f++ ) {
		const shift = .17 + ( Math.min( f, 53 ) - 27 ) * speed;
		// One frame moves the occluder by 16 pixels, the next removes it.
		if ( f === 54 ) foreground.position.x = -16 * unit;
		if ( f === 55 ) foreground.visible = false;
		scene.updateMatrixWorld();
		camera.position.set( shift * unit, 0, z );
		camera.lookAt( shift * unit, 0, 0 ); camera.updateMatrixWorld();
		GPU.beginFrame(); FrameUniforms.fields.frameIndex.value = f; taa.advance();
		const [ jx, jy ] = taa.jitter();
		setFrameCamera( camera, iw, ih, { jitterX: -jx, jitterY: jy, prevViewProj: f ? prevVP : null, prevCameraPos: f ? prevPos : null } );
		FrameUniforms.fields.outputResolution.value.set( W, H );
		prevVP.copy( FrameUniforms.fields.viewProjNoJitter.value ); prevPos.copy( FrameUniforms.fields.cameraPos.value );
		renderer.render( scene, { camera, kind: 'main', colorViews: rt.textures.map( t => t.view() ), colorFormats: rt.formats,
			clearColors: rt.textures.map( () => [ 0, 0, 0, 0 ] ), depthView: rt.depthTexture.view(), depthFormat: 'depth32float', clearDepth: 0 } );
		taa.render(); taa.endFrame(); taa.clearViewOffset(); GPU.submit();
		if ( f < 30 ) { await GPU.queue.onSubmittedWorkDone(); continue; }
		const d = new Uint16Array( ( await readTexture( taa.texture ) ).data );
		for ( let y = 3; y < H - 3; y++ ) {
			const b = Math.floor( y / band ); if ( y % band < 3 || y % band >= band - 3 ) continue;
			const center = edge( b, y + .5 ) - shift;
			if ( f >= 54 ) {
				for ( let x = Math.ceil( center - 10 ); x <= Math.floor( center - 7 ); x++ ) {
					if ( x < 0 || x >= W ) continue;
					const color = fromHalfFloat( d[ ( y * W + x ) * 4 ] );
					if ( f === 54 ) revealPeak = Math.max( revealPeak, color );
				}
				if ( f === 55 ) for ( let x = 2; x < W - 2; x++ ) removedPeak = Math.max( removedPeak, fromHalfFloat( d[ ( y * W + x ) * 4 ] ) );
				continue;
			}
			for ( let x = Math.max( 0, Math.floor( center - 3 ) ); x <= Math.min( W - 1, Math.ceil( center + 16 ) ); x++ ) {
				const dist = x + .5 - center;
				const p = y * W + x, color = fromHalfFloat( d[ p * 4 ] );
				if ( dist > 3 && dist < 8 ) { maxTrail = Math.max( maxTrail, color ); continue; }
				const e = color - reference( b, x, y, shift );
				err += Math.abs( e ); count++;
				if ( previous.has( p ) ) { residual += Math.abs( e - previous.get( p ) ); pairs++; }
				previous.set( p, e );
			}
		}
	}
	return { scale, speed, mae: +( err / count ).toFixed( 5 ), flicker: +( residual / pairs ).toFixed( 5 ), trail: +maxTrail.toFixed( 4 ), revealPeak: +revealPeak.toFixed( 4 ), removedPeak: +removedPeak.toFixed( 4 ) };
}
for ( const [ scale, stillLimit, movingLimit ] of [ [ 1, .023, .039 ], [ .85, .030, .053 ], [ .65, .048, .071 ] ] ) {
	for ( const speed of [ 0, .36, 1.28 ] ) {
		const result = await measure( scale, speed );
		console.log( JSON.stringify( result ) );
		if ( speed < 1 ) assert( result.mae < ( speed === 0 ? stillLimit : movingLimit ) );
		if ( speed === 0 ) assert( result.flicker < .013 );
		assert( result.trail < .01 && result.revealPeak < .005 && result.removedPeak < .005 );
	}
}
const e = await GPU.device.popErrorScope(); assert.equal( e, null, e?.message );
process.exit( 0 );
