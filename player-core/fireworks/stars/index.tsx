import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Explosion} from '../explosion';
import {Shrinking} from '../shrinking';
import {Star} from './star';
import {Trail} from '../trail';
export const Stars: React.FC = () => {
	return (
		<AbsoluteFill
			style={{
				rotate: '0.3rad',
			}}
		>
			<Explosion>
				<Trail extraOffset={100} amount={4}>
					<Shrinking>
						<Star />
					</Shrinking>
				</Trail>
			</Explosion>
		</AbsoluteFill>
	);
};
