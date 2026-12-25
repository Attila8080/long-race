/** the same "random" numbers every time, so a painted picture doesn't change between visits */
export function rnd(seed: number) { let s = seed * 9301 + 7; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
