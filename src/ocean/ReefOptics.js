import { ShaderModule } from '../engine/gpu/Shader.js';
import { commonModule } from '../engine/render/wgsl/common.js';

// A clear, sunlit surface layer overlies deeper blue water. The surface lighting,
// viewing ray and volumetric shaft march must use the same wavelength response.
export const reefOptics = new ShaderModule({
	name: 'reef-optics',
	deps: [commonModule],
	code: /* wgsl */`
fn reefAbsorption(depth: f32) -> vec3f {
	let shelf = (1.0 - smoothstep(3.0, 17.0, depth)) * smoothstep(-0.04, 0.42, frame.sunDir.y);
	let shallow = mix(vec3f(1.0), vec3f(.39,.69,.94), shelf);
	return frame.waterAbsorption * mix(shallow, vec3f(.45,.24,.25), smoothstep(9.0, 31.0, depth));
}
fn reefScattering(depth: f32) -> vec3f {
	return frame.waterScattering * mix(vec3f(1.0), vec3f(.65,.53,.50), smoothstep(9.0,31.0,depth));
}
fn reefRayDepth(start: f32, rise: f32, distance: f32) -> f32 {
	return max(0.0, start - .5 * rise * distance);
}
`,
});
