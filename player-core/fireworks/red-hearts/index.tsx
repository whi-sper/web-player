import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Explosion} from '../explosion';
import {Move} from '../move';
import {RedHeart} from './red-heart';
import {Shrinking} from '../shrinking';

export const RedHearts: React.FC = () => {
	return (
		<Explosion>
			<Move delay={5}>
				<AbsoluteFill style={{transform: `translateY(-100px)`}}>
					<Shrinking>
						<RedHeart />
					</Shrinking>
				</AbsoluteFill>
			</Move>
		</Explosion>
	);
};
