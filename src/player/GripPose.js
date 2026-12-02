import { Vector3 } from '../engine/index.js';

const point = new Vector3();

// The wrist is several centimetres behind the part of a curled hand that bears the grip.
export function bindGripHand( skin, side ) {
	const bone = name => skin.gltf.nodes.findIndex( n => n.name === 'Bip01 ' + side + ' ' + name );
	return {
		wrist: bone( 'Hand' ),
		palm: [ 'Finger2', 'Finger22', 'Finger31', 'Finger01' ].map( bone ),
		hook: [ 'Finger12', 'Finger22' ].map( bone ),
	};
}

export function gripCenter( skin, hand, out, pinch = false ) {
	const bones = pinch ? hand.hook : hand.palm;
	out.set( 0, 0, 0 );
	for ( const index of bones ) out.add( point.fromArray( skin.world, index * 16 + 12 ) );
	return out.multiplyScalar( 1 / bones.length );
}

// Directions in weapon space. Fingers point from wrist to knuckles. The thumb axis
// runs across the palm from little finger to index finger, along a wrapped handle.
export function weaponHandAxes( id, primary, fingers, thumb, firstPerson = false ) {
	thumb.set( 0, 1, 0 );
	if ( id === 'spear' ) {
		fingers.set( primary ? -.74 : .80, 0, primary ? -.64 : -.32 );
	} else if ( id === 'speargun' && !primary ) {
		thumb.set( 0, 0, -1 );
		fingers.set( .66, .70, 0 );
	} else if ( id === 'bow' ) {
		if ( primary || !firstPerson ) fingers.set( primary ? .52 : .40, 0, primary ? -.84 : -.92 );
		else {
			// Hook the string from the side with the wrist continuing the right forearm.
			thumb.set( .20, .80, .55 ).normalize();
			fingers.set( -.70, .35, -.55 );
		}
	} else {
		if ( id === 'speargun' ) thumb.set( 0, .96, -.28 ).normalize();
		fingers.set( -.40, 0, -.92 );
	}
	fingers.addScaledVector( thumb, -fingers.dot( thumb ) ).normalize();
}

// Each digit closes around its own contact. The two bow fingers hook the nock;
// the trigger finger follows the grip instead of curling as tightly as the others.
// Joe's bind pose already curls the outer fingers. Each handle was fitted against
// the skinned fingertips; the thicker wrapped sword grip leaves the little finger more open.
const handleCurls = { club: [1.28,1.28,1.32,.80,.32], stone_sword: [1.32,1.24,1.28,.60,.04] };
export function gripCurl( id, primary, digit ) {
	if ( primary && handleCurls[id] ) return handleCurls[id][digit];
	if ( id === 'bow' && !primary ) return digit < 3 ? 1.26 : 1.03;
	if ( id === 'speargun' ) return primary ? ( digit === 1 ? .50 : 1.08 ) : .82;
	if ( id === 'spear' && !primary ) return .92;
	return 1.15;
}


export function gripThumb( id, primary ) {
	if ( primary && handleCurls[id] ) return handleCurls[id][0];
	return id === 'bow' && !primary ? 1.07 : 1;
}
