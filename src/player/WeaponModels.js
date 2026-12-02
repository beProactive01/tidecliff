import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Group, Mesh, Quaternion, RoundedBoxGeometry, Vector3 } from '../engine/index.js';
import { KitBuilder, LAYER, Shapes, place } from '../game/StallKit.js';
import { weaponMaterial } from './WeaponFinish.js';
import { standard } from '../materials/Materials.js';

// Local +Y follows the melee grip. A nocked arrow and the spear gun both point along -Z.
const wood = [ .27, .125, .049 ], paleWood = [ .48, .29, .13 ], cord = [ .53, .40, .21 ];
const flint = [ .18, .23, .25 ], iron = [ .21, .27, .29 ], teal = [ .036, .22, .20 ];
const red = [ .49, .087, .035 ], chalk = [ .68, .62, .43 ];
const Y = new Vector3( 0, 1, 0 ), origin = new Vector3();
const nock = new Vector3(), tipPosition = new Vector3(), stringDirection = new Vector3();
export const bowNockDepth = draw => .177 + .20 * draw;
const geometries = new Map();
const turn = 2 * Math.PI;
const grainLength = .42;

function part( kit, geometry, matrix, color, layer ) {
	kit.geometry( geometry, matrix, { color, layer } );
}

function stem( kit, a, b, r1, r2, color, layer = LAYER.DRIFTWOOD, sides = 18 ) {
	const dir = new Vector3().subVectors( b, a );
	const length = dir.length();
	const center = a.clone().lerp( b, .5 );
	const matrix = place( center.x, center.y, center.z );
	matrix.compose( center, new Quaternion().setFromUnitVectors( Y, dir.normalize() ), new Vector3( 1, 1, 1 ) );
	const repeat = layer === LAYER.DRIFTWOOD ? grainLength : .19;
	kit.geometry( Shapes.cylinder( r2, r1, length, sides ), matrix, { color, layer, uvScale: [ 1, length / repeat ], params: [ .70, 0 ] } );
}

function woodenHandle( kit, profile, color, closeView ) {
	const geometry = Shapes.lathe( profile, closeView ? 24 : 14 );
	const { position, uv } = geometry.attributes;
	for ( let i = 0; i < uv.count; i++ ) uv.setXY( i, uv.getX( i ), position.getY( i ) / grainLength + .43 );
	const first = kit.layer.length;
	part( kit, geometry, place( 0, 0, 0 ), color, LAYER.DRIFTWOOD );
	for ( let i = 0; i < position.count; i++ ) {
		const aboveGrip = Math.max(0,Math.min(1,(position.getY(i)-.12)/.27));
		kit.uv2[2 * (first+i)] = .90 - .76*aboveGrip;
	}
}

// A continuous winding has a small raised crest. Keep its outside at the original grip radius.
function wraps( kit, y, radius, turns, closeView ) {
	const pitch = .012, strand = .0055, count = 18 * turns;
	const mid = y + pitch * ( turns - 1 ) / 2;
	const shell = closeView ? radius - .0015 : radius;
	kit.geometry( Shapes.cylinder( shell, shell, pitch * turns, closeView ? 20 : 12 ), place( 0, mid, 0 ), {
		color: cord, layer: LAYER.ROPE, uvScale: [ 2, pitch * turns / .065 ],
	} );
	if ( !closeView ) return; // The cord texture carries the grooves on distant patrols.
	const path = [];
	for ( let i = 0; i <= count; i++ ) {
		const angle = turn * i / 18;
		const r = radius - strand - .0018 * Math.max( 0, 1 - Math.min( i, count - i ) / 8 );
		path.push( new Vector3( r * Math.sin( angle ), y + ( turns - 1 ) * pitch * i / count, r * Math.cos( angle ) ) );
	}
	const first = kit.layer.length;
	kit.rope( path, strand, cord, 6 );
	for ( let i = first; i < kit.layer.length; i++ ) {
		kit.uv[ i * 2 ] /= .065; // metres along the winding
		kit.uv[ i * 2 + 1 ] *= .65;
	}
}

// Flaked stone has a wandering ridge and a different plane on each side of a chip.
function stoneBlade( kit, rings ) {
	const pos = [], uv = [];
	// Each ring has two cutting edges, two ridges and four shallow flake scars.
	// A planar projection follows the stone across facets without restarting the texture on each chip.
	const sections = rings.map( ( [ y, width, depth, dx ], i ) => {
		const a = Math.sin( 2.7 * i ), b = Math.cos( 4.1 * i );
		return [
			[dx+width, y, 0],
			[dx+width*(.53+.12*a), y+depth*.16, -depth*(.72+.13*b)],
			[dx+width*.12, y, -depth],
			[dx-width*(.52+.12*b), y-depth*.22, -depth*(.68+.16*a)],
			[dx-width, y, 0],
			[dx-width*(.54+.08*a), y+depth*.21, depth*(.72-.15*b)],
			[dx-width*.22, y, depth],
			[dx+width*(.54-.12*b), y-depth*.19, depth*(.71-.15*a)],
		];
	} );
	for ( let i = 1; i < sections.length; i++ ) {
		const a = sections[ i - 1 ], b = sections[ i ];
		for ( let j = 0; j < a.length; j++ ) {
			const next = ( j + 1 ) % a.length;
			const vertices = ( i+j ) % 2 ? [a[j],a[next],b[j],a[next],b[next],b[j]] : [a[j],a[next],b[next],a[j],b[next],b[j]];
			for ( const [ x, y, z ] of vertices ) {
				pos.push( x, y, z );
				uv.push( (.88*x + .47*y + .21*z) / .34 + .17, (.88*y - .47*x + .09*z) / .34 + .36 );
			}
		}
	}
	const blade = new BufferGeometry();
	blade.setAttribute( 'position', new Float32BufferAttribute( pos, 3 ) );
	blade.setAttribute( 'uv', new Float32BufferAttribute( uv, 2 ) );
	blade.computeVertexNormals();
	part( kit, blade, place( 0, 0, 0 ), flint, LAYER.FLINT );
}

// One bent stave, with continuous growth rings and smooth normals through the bends.
function bowStave( kit, closeView ) {
	const limb = [ [0,0,.026], [.16,.014,.024], [.32,.064,.019], [.45,.132,.013], [.54,.198,.007], [.58,.177,.005], [.582,.176,.001] ];
	const points = [...limb.slice(1).reverse().map( ([y,z,r]) => [-y,z,r] ), ...limb];
	const spline = new CatmullRomCurve3( points.map( ([y,z,r]) => new Vector3(r,y,z) ) );
	const rings = spline.getPoints( closeView ? 36 : 18 );
	let arc = 0;
	const profile = rings.map( (ring,i) => {
		if (i) arc += Math.hypot( ring.y-rings[i-1].y, ring.z-rings[i-1].z );
		return [Math.max(.0005,ring.x),arc];
	} );
	const stave = Shapes.lathe( profile, closeView ? 16 : 10 );
	const { position, normal, uv } = stave.attributes;
	for (let j=0; j<position.count; j++) {
		const i = j % rings.length;
		const before = rings[Math.max(0,i-1)], after = rings[Math.min(rings.length-1,i+1)];
		const dy = after.y-before.y, dz = after.z-before.z, len = Math.hypot(dy,dz);
		const cy = dy/len, cz = dz/len, z = position.getZ(j);
		const ny = normal.getY(j), nz = normal.getZ(j);
		position.setXYZ(j,position.getX(j),rings[i].y-z*cz,rings[i].z+z*cy);
		normal.setXYZ(j,normal.getX(j),ny*cy-nz*cz,ny*cz+nz*cy);
		uv.setXY(j,uv.getX(j),profile[i][1]/grainLength+.17);
	}
	const first = kit.layer.length;
	part( kit, stave, place(0,0,0), paleWood, LAYER.DRIFTWOOD );
	for ( let i = 0; i < position.count; i++ ) {
		kit.uv2[2 * (first+i)] = .30 + .57 * Math.max(0,1 - Math.abs(position.getY(i))/.2);
	}
}

function frameGeometry( id, closeView ) {
	const kit = new KitBuilder( null, 43 );
	if ( id === 'club' ) {
		const profile = [ [ 0, -.19 ], [ .031, -.18 ], [ .026, -.12 ], [ .021, .08 ], [ .032, .23 ], [ .066, .40 ], [ .076, .49 ], [ .058, .56 ], [ .024, .59 ], [ 0, .592 ] ];
		woodenHandle( kit, profile, wood, closeView );
		wraps( kit, -.12, .028, 5, closeView );
		part( kit, Shapes.lathe( [[.066,-.012],[.068,-.012],[.071,.011],[.070,.013]], closeView ? 28 : 18 ), place( 0, .40, 0 ), teal, LAYER.PAINTED );
	} else if ( id === 'spear' ) {
		stem( kit, new Vector3( 0, -.475, 0 ), new Vector3( 0, .645, 0 ), .024, .017, paleWood );
		stoneBlade( kit, [ [ .59, .012, .009, 0 ], [ .65, .044, .021, .002 ], [ .70, .056, .024, -.003 ], [ .76, .041, .018, .002 ], [ .82, .030, .014, -.004 ], [ .92, .0005, .001, .012 ] ] );
		wraps( kit, .57, .026, 6, closeView );
		wraps( kit, -.085, .024, 4, closeView );
	} else if ( id === 'stone_sword' ) {
		woodenHandle( kit, [ [ 0, -.19 ], [ .035, -.18 ], [ .026, -.13 ], [ .025, .095 ], [ .040, .12 ], [ 0, .135 ] ], wood, closeView );
		stoneBlade( kit, [ [ .085, .028, .018, 0 ], [ .135, .060, .032, 0 ], [ .19, .075, .035, -.006 ], [ .25, .057, .029, .005 ], [ .33, .076, .026, .002 ], [ .41, .062, .023, -.007 ], [ .51, .051, .022, -.008 ], [ .59, .033, .013, -.01 ], [ .68, .001, .001, -.023 ] ] );
		wraps( kit, -.095, .029, 8, closeView );
		part( kit, Shapes.cylinder( .045, .042, .027, closeView ? 20 : 12 ), place( 0, .105, 0 ), teal, LAYER.PAINTED );
	} else if ( id === 'bow' ) {
		bowStave( kit, closeView );
		wraps( kit, -.064, .029, 10, closeView );
	} else if ( id === 'speargun' ) {
		const front = new Vector3( 0, .077, -.55 );
		stem( kit, new Vector3( 0, .061, .15 ), front, .042, .026, teal, LAYER.PAINTED, 24 );
		stem( kit, new Vector3( 0, -.102, .040 ), new Vector3( 0, .065, -.025 ), .032, .035, wood );
		stem( kit, new Vector3( 0, .060, -.52 ), new Vector3( 0, .060, -.595 ), .034, .028, iron, LAYER.TIN );
		for ( const side of [ -1, 1 ] ) {
			const first = kit.layer.length;
			kit.rope( [ new Vector3( side * .027, .085, -.52 ), new Vector3( side * .043, .10, -.39 ), new Vector3( side * .027, .107, -.10 ), new Vector3( 0, .11, -.077 ) ], .007, red, 8 );
			for ( let i = first; i < kit.layer.length; i++ ) {
				kit.layer[i] = LAYER.FLOAT;
				const along = kit.uv[i*2];
				kit.uv[i*2] = kit.uv[i*2+1];
				kit.uv[i*2+1] = along / .19;
			}
		}
		part( kit, new RoundedBoxGeometry( .077, .076, .055, 1, .009 ), place( 0, .062, .13 ), [.19,.20,.16], LAYER.FLOAT );

	} else throw new Error( 'Unknown weapon: ' + id );
	return kit.build();
}

function cachedGeometry( key, create ) {
	if ( !geometries.has( key ) ) geometries.set( key, create() );
	return geometries.get( key );
}

function arrowFletching( kit ) {
	// The little ridge on each side catches light as the arrow turns.
	const outline = [ [.50,.003], [.52,.010], [.55,.017], [.58,.022], [.603,.023], [.616,.020], [.635,.011] ];
	const rows = outline.map( ([z,h]) => [ [.006,0,z], [.006+h*.5,.002,z], [.006+h,0,z], [.006+h*.5,-.0015,z] ] );
	const pos = [], uv = [];
	for ( let i = 1; i < rows.length; i++ ) {
		const a = rows[i-1], b = rows[i];
		for ( let j = 0; j < 4; j++ ) {
			const next = (j+1)%4;
			for ( const p of [a[j],b[j],b[next],a[j],b[next],a[next]] ) {
				pos.push(...p);
				uv.push(p[0],p[2]);
			}
		}
	}
	const feather = new BufferGeometry();
	feather.setAttribute('position',new Float32BufferAttribute(pos,3));
	feather.setAttribute('uv',new Float32BufferAttribute(uv,2));
	feather.computeVertexNormals();
	for ( let vane = 0; vane < 3; vane++ ) {
		const start = kit.layer.length;
		part(kit,feather,place(0,0,0,0,0,vane*turn/3),vane===0 ? red : chalk,LAYER.PLAIN);
		for ( let j = start; j < kit.layer.length; j++ ) {
			const across = (pos[(j-start)*3]-.006)/.023;
			const tone = .66+.34*across;
			for (let c=0;c<3;c++) kit.col[4*j+c] *= tone;
		}
	}
}

export function createProjectileModel( id ) {
	const geo = cachedGeometry( id + '-bolt', () => {
		const kit = new KitBuilder( null, 9 ), arrow = id === 'bow', length = arrow ? .65 : .74;
		const tip = new Vector3( 0, 0, .086 );
		stem( kit, tip, new Vector3( 0, 0, length ), .007, .006, arrow ? paleWood : iron, arrow ? LAYER.DRIFTWOOD : LAYER.TIN, 7 );
		stem( kit, origin, tip, .0005, .019, arrow ? flint : iron, arrow ? LAYER.FLINT : LAYER.TIN, 5 );
		if ( arrow ) {
			arrowFletching(kit);
		} else stem( kit, tip, new Vector3( .018, .008, .146 ), .005, .002, iron, LAYER.TIN, 5 );
		return kit.build();
	} );
	return new Mesh( geo, weaponMaterial );
}

export function createWeaponModel( id, closeView = false ) {
	const group = new Group();
	group.name = id;
	const key = closeView ? id + '-held' : id;
	group.add( new Mesh( cachedGeometry( key, () => frameGeometry( id, closeView ) ), weaponMaterial ) );
	if ( id === 'bow' || id === 'speargun' ) {
		const bolt = createProjectileModel( id );
		group.userData.projectile = bolt;
		group.add( bolt );
		if ( id === 'bow' ) {
			const wire = cachedGeometry( 'bowstring', () => Shapes.cylinder( .0024, .0024, 1, 5 ) );
			group.userData.strings = [ new Mesh( wire, stringMaterial ), new Mesh( wire, stringMaterial ) ];
			group.add( ...group.userData.strings );
		}
		setWeaponDraw( group, 0, true );
	}
	return group;
}

const stringMaterial = standard( { name: 'Waxed bowstring', color: 0xc7ad78, underwaterLighting: 'lite', roughness: .93 } );
export function createHarpoonLine() {
	const geometry = cachedGeometry( 'harpoon-line', () => Shapes.cylinder( .003, .003, 1, 5 ) );
	return new Mesh( geometry, stringMaterial );
}

export function setWeaponDraw( group, draw, loaded ) {
	const bolt = group.userData.projectile;
	if ( !bolt ) return;
	bolt.visible = loaded;
	if ( group.name === 'speargun' ) { bolt.position.set( 0, .111, -.69 ); return; }
	nock.set( .013, .045, bowNockDepth( draw ) );
	bolt.position.set( nock.x, nock.y, nock.z - .65 );
	for ( let i = 0; i < 2; i++ ) {
		tipPosition.set( 0, i ? .58 : -.58, .177 );
		const wire = group.userData.strings[i];
		stringDirection.subVectors( tipPosition, nock );
		wire.position.copy( nock ).lerp( tipPosition, .5 );
		wire.scale.y = stringDirection.length();
		wire.quaternion.setFromUnitVectors( Y, stringDirection.normalize() );
	}
}
