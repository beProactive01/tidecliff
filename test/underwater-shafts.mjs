import assert from 'node:assert/strict';
import './headless.mjs';
import { GPU, RenderTarget, ShaderModule, UniformBlock } from '../src/engine/webgpu.js';
import { G, setFrameCamera } from '../src/engine/render/Frame.js';
import { PerspectiveCamera } from '../src/engine/index.js';
import { FLASH } from '../src/materials/LocalLights.js';
import { Underwater } from '../src/post/Underwater.js';
import { readTexture } from '../src/engine/gpu/Readback.js';
import { fromHalfFloat } from '../src/engine/math/DataUtils.js';

await GPU.init( { headless: true } );
GPU.device.pushErrorScope( 'validation' );
const w = 160, h = 96;
const scene = new RenderTarget( w, h, { colors: [ 'rgba8unorm' ], depth: 'depth32float' } );
const camera = new PerspectiveCamera( 62, w / h, .1, 200 );
const query = { module: new ShaderModule( { name: 'testWaterQuery', code: `
fn waterQueryCameraState() -> vec4f { return vec4f( frame.seaLevel, 0., 0., 0. ); }
fn waterQueryHeightAtXZ( xz: vec2f ) -> f32 { return frame.seaLevel; }` } ) };
const cloud = new UniformBlock( 'TestCloud', { transmission: [ 'f32', 1 ] } );
const clouds = { shadowModule: new ShaderModule( { name: 'testCloudShadow', uniforms: cloud, uniformName: 'testCloud',
	code: 'fn cloudsShadow( xz: vec2f ) -> f32 { return testCloud.transmission; }' } ) };
const water = new Underwater( { depthTexture: scene.depthTexture, maskTexture: scene.texture, query, clouds,
	caustics: { module: new ShaderModule( { name: 'testCaustics', code: `
fn causticsDetailK( xz: vec2f ) -> f32 { return 1.; }
fn causticsSampleShaft( P: vec3f, depth: f32, level: f32, detailK: f32 ) -> vec3f { return vec3f( 1. ); }` } ) } } );
water.setSize( w, h );
G.sunDir.value.set( 1, .48, 0 ).normalize();
G.sunColor.value.setRGB( 3, 3, 3 );
G.time.value = 17;
camera.position.set( -8, -6, 554 );

async function render( x, rise = .35 ) {

	camera.lookAt( camera.position.x + x, camera.position.y + rise, camera.position.z );
	camera.updateMatrixWorld();
	setFrameCamera( camera, w, h );
	water.updateCamera( camera );
	GPU.beginFrame();
	water.renderShafts( true );
	GPU.submit();
	const { data } = await readTexture( water.shaftTarget.texture );
	const pixels = new Uint16Array( data );
	const green = [];
	for ( let i = 1; i < pixels.length; i += 4 ) green.push( fromHalfFloat( pixels[ i ] ) );
	assert( green.every( Number.isFinite ) );
	green.sort( ( a, b ) => a - b );
	return { mean: green.reduce( ( a, b ) => a + b, 0 ) / green.length,
		lo: green[ Math.floor( green.length * .1 ) ], hi: green[ Math.floor( green.length * .9 ) ] };

}

const sun = await render( 1 ), away = await render( -1 );
assert( sun.mean > away.mean * 1.6 );
assert( sun.hi > sun.lo * 2 && sun.hi < .3 );
G.seaLevel.value = .46;
const highTide = await render( 1 );
assert( Math.abs( highTide.mean - sun.mean ) > .0001 );
camera.position.y += .46;
const withTide = await render( 1 );
assert( Math.abs( withTide.mean - sun.mean ) < .001 );
G.seaLevel.value = 0;
camera.position.y = -.2;
assert.equal( ( await render( 1 ) ).mean, 0 );
camera.position.y = -6;
cloud.fields.transmission.value = .2;
const shade = await render( 1 );
assert( Math.abs( shade.mean / sun.mean - .2 ) < .01 );
G.night.value = 1;
assert.equal( ( await render( 1 ) ).mean, 0 );
FLASH.on.value = 1;
FLASH.pos.value.copy( camera.position );
FLASH.dir.value.set( 1, .35, 0 ).normalize();
FLASH.col.value.set( 10, 10, 10 );
assert( ( await render( 1 ) ).mean > 0 );
water.renderShafts( false );
assert.equal( water.uniforms.fields.hasShafts.value, 0 );
const error = await GPU.device.popErrorScope();
assert.equal( error, null, error?.message );
console.log( 'Underwater shafts · sun, backscatter, cloud transmission', sun, away.mean, shade.mean );
process.exit( 0 );
