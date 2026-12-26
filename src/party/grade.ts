// Grades from S+ down to E-, the same in every game that gives them. stamp.ts draws them. No DOM.
/** from how many points out of a hundred each one starts */
export const GRADES: [number, string][] = [[97, 'S+'], [92, 'S'], [87, 'S-'], [82, 'A+'], [77, 'A'], [72, 'A-'], [67, 'B+'], [61, 'B'], [55, 'B-'], [49, 'C+'], [43, 'C'], [37, 'C-'], [31, 'D+'], [25, 'D'], [19, 'D-'], [13, 'E+'], [7, 'E'], [-1, 'E-']];
export const grade = (x: number) => GRADES.filter(([k]) => x >= k)[0][1];
