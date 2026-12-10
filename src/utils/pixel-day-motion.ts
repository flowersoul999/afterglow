export type DayPoint = { x: number; y: number };

export function solveDayLimb(
	origin: DayPoint,
	target: DayPoint,
	upper: number,
	lower: number,
	bend: number,
): { joint: DayPoint; end: DayPoint } {
	const dx = target.x - origin.x;
	const dy = target.y - origin.y;
	const requested = Math.hypot(dx, dy);
	const distance = Math.max(
		Math.abs(upper - lower) + 0.001,
		Math.min(upper + lower - 0.001, requested),
	);
	const base = requested > 0.0001 ? Math.atan2(dy, dx) : Math.PI / 2;
	const end = {
		x: origin.x + Math.cos(base) * distance,
		y: origin.y + Math.sin(base) * distance,
	};
	const angle =
		base +
		bend *
			Math.acos(
				Math.max(
					-1,
					Math.min(
						1,
						(upper * upper + distance * distance - lower * lower) /
							(2 * upper * distance),
					),
				),
			);
	return {
		joint: {
			x: origin.x + Math.cos(angle) * upper,
			y: origin.y + Math.sin(angle) * upper,
		},
		end,
	};
}
