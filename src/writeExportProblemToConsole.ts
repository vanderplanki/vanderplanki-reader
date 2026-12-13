import { ExportProblem } from './exportProblem';

export function writeExportProblemToConsole(problem: ExportProblem): void {

    console.log(`[${problem.relativePath}]`);
    console.group();
    try {
        console.log('');
        console.log(problem.error); // an error is written with its stack
        console.log('');
    } finally {
        console.groupEnd();
    }

}
