import React from 'react';
import {Sequence} from 'remotion';
import {Dot} from './dot';
import {Explosion} from '../explosion';
import {Shrinking} from '../shrinking';
import {Trail} from '../trail';
export const Dots: React.FC = () => {
	return (
		<Explosion>
			<Trail amount={4}>
				<Shrinking>
					<Sequence from={5}>
						<Dot />
					</Sequence>
				</Shrinking>
			</Trail>
		</Explosion>
	);
};
