import { IExecuteFunctions, ILoadOptionsFunctions, INodeExecutionData, INodePropertyOptions, INodeType, INodeTypeDescription } from 'n8n-workflow';
export declare class Contabo implements INodeType {
    description: INodeTypeDescription;
    methods: {
        loadOptions: {
            getImages(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]>;
            getInstances(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]>;
            getSecrets(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]>;
            getTags(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]>;
            getObjectStorages(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]>;
            getPrivateNetworks(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]>;
            getFirewalls(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]>;
        };
    };
    execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]>;
}
