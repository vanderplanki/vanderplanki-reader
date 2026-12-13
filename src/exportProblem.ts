// Something that couldn't be exported. An export goes on with the rest and reports its problems.
export interface ExportProblem {

    readonly relativePath: string;
    readonly error: unknown;

}
