import type { StackTraceNodeWithId } from '../../proto/nodes';
import type {
    SamplerData,
    SamplerDataDictionary,
    SourceMap,
    StackTraceNode,
} from '../../proto/spark_pb';

export type SourcesMapProps = Pick<
    SamplerData,
    | 'classSources'
    | 'methodSources'
    | 'lineSources'
    | 'sourceMap'
    | 'dictionary'
>;

export default class SourcesMap {
    static excludes: (node: StackTraceNode) => boolean = node =>
        node.className.startsWith(
            'com.destroystokyo.paper.event.executor.asm.generated.'
        );

    static createFromExisting(map: SourcesMap) {
        return new SourcesMap(map.sources, map.idToSource);
    }

    static create(nodes: StackTraceNodeWithId[], props: SourcesMapProps) {
        if (props.classSources || props.methodSources || props.lineSources) {
            return this.createV1(
                nodes,
                props.classSources,
                props.methodSources,
                props.lineSources
            );
        }
        if (props.sourceMap && props.dictionary) {
            return this.createV2(nodes, props.sourceMap, props.dictionary);
        }

        // fallback
        return new SourcesMap([], new Map());
    }

    static createV2(
        nodes: StackTraceNodeWithId[],
        sourceMap: SourceMap,
        dictionary: SamplerDataDictionary
    ) {
        const classSources: Record<string, string> = {};
        const methodSources: Record<string, string> = {};
        const lineSources: Record<string, string> = {};

        for (const { sourceId, classNameId } of sourceMap.classes) {
            const source = dictionary.sources[sourceId];
            const className = dictionary.classNames[classNameId];
            classSources[className] = source;
        }

        for (const {
            sourceId,
            classNameId,
            methodNameId,
            methodDescriptionId,
        } of sourceMap.methodCalls) {
            const source = dictionary.sources[sourceId];
            const className = dictionary.classNames[classNameId];
            const methodName = dictionary.methodNames[methodNameId];
            const methodDescription =
                dictionary.methodDescriptions[methodDescriptionId];
            const key = `${className};${methodName};${methodDescription}`;
            methodSources[key] = source;
        }

        for (const {
            sourceId,
            classNameId,
            lineNumber,
        } of sourceMap.methodCallsByLine) {
            const source = dictionary.sources[sourceId];
            const className = dictionary.classNames[classNameId];
            const key = `${className};${lineNumber}`;
            lineSources[key] = source;
        }

        return this.createV1(nodes, classSources, methodSources, lineSources);
    }

    static createV1(
        nodes: StackTraceNodeWithId[],
        classSources: Record<string, string>,
        methodSources: Record<string, string>,
        lineSources: Record<string, string>
    ) {
        const sources = Array.from(
            new Set([
                ...Object.values(classSources || {}),
                ...Object.values(methodSources || {}),
                ...Object.values(lineSources || {}),
            ])
        );

        const idToSource = new Map<number, string>();

        for (const node of nodes) {
            if (node.className && !SourcesMap.excludes(node)) {
                let source;

                if (methodSources && node.methodName && node.methodDesc) {
                    source =
                        methodSources[
                            `${node.className};${node.methodName};${node.methodDesc}`
                        ];
                }
                if (!source && lineSources && node.lineNumber) {
                    source =
                        lineSources[`${node.className};${node.lineNumber}`];
                }
                if (!source && classSources) {
                    source = classSources[node.className];
                }

                if (source && !['minecraft', 'java'].includes(source)) {
                    idToSource.set(node.id as number, source);
                }
            }
        }

        return new SourcesMap(sources, idToSource);
    }

    constructor(
        readonly sources: string[],
        readonly idToSource: Map<number, string>
    ) {}

    public getSource(id: number): string | undefined {
        return this.idToSource.get(id);
    }

    public getSources() {
        return this.sources;
    }

    public hasSources() {
        return this.idToSource.size > 0;
    }
}
