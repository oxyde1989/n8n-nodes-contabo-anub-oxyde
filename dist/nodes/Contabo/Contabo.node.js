"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Contabo = void 0;
const n8n_workflow_1 = require("n8n-workflow");
function generateUuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}
async function fetchAccessToken(context) {
    const credentials = await context.getCredentials('contaboApi');
    const tokenResponse = await context.helpers.httpRequest({
        method: 'POST',
        url: 'https://auth.contabo.com/auth/realms/contabo/protocol/openid-connect/token',
        body: new URLSearchParams({
            client_id: credentials.clientId,
            client_secret: credentials.clientSecret,
            username: credentials.apiUser,
            password: credentials.apiPassword,
            grant_type: 'password',
        }).toString(),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    return tokenResponse.access_token;
}
function buildHeaders(accessToken, requestId) {
    return {
        Authorization: `Bearer ${accessToken}`,
        'x-request-id': requestId || generateUuid(),
        'Content-Type': 'application/json',
    };
}
async function makePaginatedRequest(method, path, qs, headers, limit) {
    const returnData = [];
    let page = 1;
    let totalPages = 1;
    const pageSize = 100;
    do {
        const response = await this.helpers.httpRequest({
            method,
            url: `https://api.contabo.com${path}`,
            qs: { ...qs, page, size: pageSize },
            headers,
        });
        if (response && response.data) {
            returnData.push(...response.data);
        }
        if (response && response._pagination) {
            totalPages = response._pagination.totalPages;
        }
        page++;
    } while (page <= totalPages && returnData.length < limit);
    return returnData.slice(0, limit);
}
function toNumber(val) {
    return typeof val === 'string' ? parseInt(val, 10) : val;
}
async function resolveSecretPassword(passwordInput, headers) {
    if (passwordInput === undefined || passwordInput === null) {
        return null;
    }
    const passwordStr = String(passwordInput).trim();
    if (!passwordStr) {
        return null;
    }
    if (/^\d+$/.test(passwordStr)) {
        return parseInt(passwordStr, 10);
    }
    try {
        const response = await this.helpers.httpRequest({
            method: 'POST',
            url: 'https://api.contabo.com/v1/secrets',
            headers,
            body: {
                name: `n8n-auto-${Date.now()}`,
                value: passwordStr,
                type: 'password',
            },
        });
        if (response && response.data && response.data[0] && typeof response.data[0].secretId === 'number') {
            return response.data[0].secretId;
        }
        else if (response && response.data && typeof response.data.secretId === 'number') {
            return response.data.secretId;
        }
        else if (response && response.data && response.data[0] && typeof response.data[0].secretId === 'string') {
            return parseInt(response.data[0].secretId, 10);
        }
        else if (response && response.data && typeof response.data.secretId === 'string') {
            return parseInt(response.data.secretId, 10);
        }
    }
    catch (error) {
        throw new Error(`Failed to automatically create secret for password: ${error.message || error}`);
    }
    return null;
}
class Contabo {
    constructor() {
        this.description = {
            displayName: 'Contabo',
            name: 'contabo',
            icon: 'file:contabo.svg',
            group: ['transform'],
            version: 1,
            subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
            description: 'Manage Contabo compute instances, snapshots, custom images, object storage, private networks, firewalls, secrets, and tags.',
            defaults: { name: 'Contabo' },
            inputs: [n8n_workflow_1.NodeConnectionTypes.Main],
            outputs: [n8n_workflow_1.NodeConnectionTypes.Main],
            credentials: [{ name: 'contaboApi', required: true }],
            properties: [
                {
                    displayName: 'Resource',
                    name: 'resource',
                    type: 'options',
                    noDataExpression: true,
                    options: [
                        { name: 'Firewall', value: 'firewall' },
                        { name: 'Image', value: 'image' },
                        { name: 'Instance', value: 'instance' },
                        { name: 'Object Storage', value: 'objectStorage' },
                        { name: 'Private Network', value: 'privateNetwork' },
                        { name: 'Secret', value: 'secret' },
                        { name: 'Snapshot', value: 'snapshot' },
                        { name: 'Tag', value: 'tag' },
                        { name: 'VNC', value: 'vnc' },
                    ],
                    default: 'instance',
                },
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['instance'] } },
                    options: [
                        {
                            name: 'Action',
                            value: 'action',
                            description: 'Perform an action on an instance (Start, Stop, Restart, Shutdown, Rescue, Reset Password)',
                            action: 'Perform action on instance',
                        },
                        {
                            name: 'Create',
                            value: 'create',
                            description: 'Create a new compute instance',
                            action: 'Create compute instance',
                        },
                        {
                            name: 'Get',
                            value: 'get',
                            description: 'Get details of a specific instance',
                            action: 'Get compute instance details',
                        },
                        {
                            name: 'Get Many',
                            value: 'getAll',
                            description: 'List many compute instances',
                            action: 'List compute instances',
                        },
                        {
                            name: 'Reinstall',
                            value: 'reinstall',
                            description: 'Reinstall a specific instance with a new image',
                            action: 'Reinstall compute instance',
                        },
                        {
                            name: 'Update',
                            value: 'update',
                            description: 'Update metadata for a specific instance',
                            action: 'Update compute instance metadata',
                        },
                    ],
                    default: 'getAll',
                },
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['snapshot'] } },
                    options: [
                        {
                            name: 'Create',
                            value: 'create',
                            description: 'Create a snapshot of an instance',
                            action: 'Create snapshot',
                        },
                        {
                            name: 'Delete',
                            value: 'delete',
                            description: 'Delete a snapshot',
                            action: 'Delete snapshot',
                        },
                        {
                            name: 'Get',
                            value: 'get',
                            description: 'Get a specific snapshot by ID',
                            action: 'Get snapshot details',
                        },
                        {
                            name: 'Get Many',
                            value: 'getAll',
                            description: 'List many snapshots for an instance',
                            action: 'List snapshots',
                        },
                        {
                            name: 'Rollback',
                            value: 'rollback',
                            description: 'Revert an instance to a specific snapshot',
                            action: 'Rollback to snapshot',
                        },
                        {
                            name: 'Update',
                            value: 'update',
                            description: 'Update name or description of a snapshot',
                            action: 'Update snapshot',
                        },
                    ],
                    default: 'getAll',
                },
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['image'] } },
                    options: [
                        {
                            name: 'Create (Custom)',
                            value: 'create',
                            description: 'Upload a custom image (.qcow2 or .iso)',
                            action: 'Upload custom image',
                        },
                        {
                            name: 'Delete (Custom)',
                            value: 'delete',
                            description: 'Delete an uploaded custom image',
                            action: 'Delete custom image',
                        },
                        {
                            name: 'Get',
                            value: 'get',
                            description: 'Get a specific image by ID',
                            action: 'Get image details',
                        },
                        {
                            name: 'Get Many',
                            value: 'getAll',
                            description: 'List many available standard and custom images',
                            action: 'List images',
                        },
                        {
                            name: 'Update (Custom)',
                            value: 'update',
                            description: 'Update the name of a custom image',
                            action: 'Update custom image name',
                        },
                    ],
                    default: 'getAll',
                },
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['objectStorage'] } },
                    options: [
                        {
                            name: 'Cancel',
                            value: 'cancel',
                            description: 'Cancel object storage at the next possible date',
                            action: 'Cancel object storage',
                        },
                        {
                            name: 'Create',
                            value: 'create',
                            description: 'Purchase a new object storage',
                            action: 'Create object storage',
                        },
                        {
                            name: 'Get',
                            value: 'get',
                            description: 'Get details of a specific object storage',
                            action: 'Get object storage details',
                        },
                        {
                            name: 'Get Many',
                            value: 'getAll',
                            description: 'List many purchased object storages',
                            action: 'List object storages',
                        },
                        {
                            name: 'Resize',
                            value: 'resize',
                            description: 'Upgrade storage size or configure auto-scaling',
                            action: 'Resize object storage',
                        },
                        {
                            name: 'Update',
                            value: 'update',
                            description: 'Update display name of object storage',
                            action: 'Update object storage',
                        },
                    ],
                    default: 'getAll',
                },
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['privateNetwork'] } },
                    options: [
                        {
                            name: 'Add Instance',
                            value: 'addInstance',
                            description: 'Add a compute instance to a private network',
                            action: 'Add instance to private network',
                        },
                        {
                            name: 'Create',
                            value: 'create',
                            description: 'Create a new private network',
                            action: 'Create private network',
                        },
                        {
                            name: 'Delete',
                            value: 'delete',
                            description: 'Delete a private network',
                            action: 'Delete private network',
                        },
                        {
                            name: 'Get',
                            value: 'get',
                            description: 'Get details of a specific private network',
                            action: 'Get private network details',
                        },
                        {
                            name: 'Get Many',
                            value: 'getAll',
                            description: 'List many private networks',
                            action: 'List private networks',
                        },
                        {
                            name: 'Remove Instance',
                            value: 'removeInstance',
                            description: 'Remove a compute instance from a private network',
                            action: 'Remove instance from private network',
                        },
                        {
                            name: 'Update',
                            value: 'update',
                            description: 'Update a private network',
                            action: 'Update private network',
                        },
                    ],
                    default: 'getAll',
                },
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['firewall'] } },
                    options: [
                        {
                            name: 'Add Instance',
                            value: 'addInstance',
                            description: 'Assign a compute instance to a firewall',
                            action: 'Add instance to firewall',
                        },
                        {
                            name: 'Create',
                            value: 'create',
                            description: 'Create a new firewall definition',
                            action: 'Create firewall',
                        },
                        {
                            name: 'Delete',
                            value: 'delete',
                            description: 'Delete an existing firewall',
                            action: 'Delete firewall',
                        },
                        {
                            name: 'Get',
                            value: 'get',
                            description: 'Get a specific firewall by ID',
                            action: 'Get firewall details',
                        },
                        {
                            name: 'Get Many',
                            value: 'getAll',
                            description: 'List all firewalls',
                            action: 'List firewalls',
                        },
                        {
                            name: 'Remove Instance',
                            value: 'removeInstance',
                            description: 'Remove a compute instance from a firewall',
                            action: 'Remove instance from firewall',
                        },
                        {
                            name: 'Update',
                            value: 'update',
                            description: 'Update firewall name or description',
                            action: 'Update firewall',
                        },
                    ],
                    default: 'getAll',
                },
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['secret'] } },
                    options: [
                        {
                            name: 'Create',
                            value: 'create',
                            description: 'Create a new password or SSH key secret',
                            action: 'Create secret',
                        },
                        {
                            name: 'Delete',
                            value: 'delete',
                            description: 'Delete a secret by ID',
                            action: 'Delete secret',
                        },
                        {
                            name: 'Get',
                            value: 'get',
                            description: 'Get details of a specific secret',
                            action: 'Get secret details',
                        },
                        {
                            name: 'Get Many',
                            value: 'getAll',
                            description: 'List many secrets',
                            action: 'List secrets',
                        },
                    ],
                    default: 'getAll',
                },
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['tag'] } },
                    options: [
                        {
                            name: 'Create',
                            value: 'create',
                            description: 'Create a new tag',
                            action: 'Create tag',
                        },
                        {
                            name: 'Delete',
                            value: 'delete',
                            description: 'Delete a tag by ID',
                            action: 'Delete tag',
                        },
                        {
                            name: 'Get',
                            value: 'get',
                            description: 'Get details of a specific tag',
                            action: 'Get tag details',
                        },
                        {
                            name: 'Get Many',
                            value: 'getAll',
                            description: 'List many tags',
                            action: 'List tags',
                        },
                        {
                            name: 'Update',
                            value: 'update',
                            description: 'Update name, color, or description of a tag',
                            action: 'Update tag',
                        },
                    ],
                    default: 'getAll',
                },
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['vnc'] } },
                    options: [
                        {
                            name: 'Get',
                            value: 'get',
                            description: 'Get VNC access details for an instance',
                            action: 'Get VNC access',
                        },
                    ],
                    default: 'get',
                },
                {
                    displayName: 'Instance Name or ID',
                    name: 'instanceId',
                    type: 'options',
                    required: true,
                    typeOptions: { loadOptionsMethod: 'getInstances' },
                    displayOptions: {
                        show: {
                            resource: ['instance'],
                            operation: ['get', 'update', 'reinstall', 'action', 'delete'],
                        },
                    },
                    default: '',
                    description: 'The unique identifier of the compute instance. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                },
                {
                    displayName: 'Instance Name or ID',
                    name: 'instanceId',
                    type: 'options',
                    required: true,
                    typeOptions: { loadOptionsMethod: 'getInstances' },
                    displayOptions: {
                        show: {
                            resource: ['snapshot'],
                        },
                    },
                    default: '',
                    description: 'The unique identifier of the compute instance. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                },
                {
                    displayName: 'Instance Name or ID',
                    name: 'instanceId',
                    type: 'options',
                    required: true,
                    typeOptions: { loadOptionsMethod: 'getInstances' },
                    displayOptions: {
                        show: {
                            resource: ['vnc'],
                        },
                    },
                    default: '',
                    description: 'The unique identifier of the compute instance. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                },
                {
                    displayName: 'Instance Name or ID',
                    name: 'memberInstanceId',
                    type: 'options',
                    required: true,
                    typeOptions: { loadOptionsMethod: 'getInstances' },
                    displayOptions: {
                        show: {
                            resource: ['privateNetwork', 'firewall'],
                            operation: ['addInstance', 'removeInstance'],
                        },
                    },
                    default: '',
                    description: 'The compute instance to add or remove. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                },
                {
                    displayName: 'Action Name',
                    name: 'actionName',
                    type: 'options',
                    required: true,
                    displayOptions: { show: { resource: ['instance'], operation: ['action'] } },
                    options: [
                        { name: 'Rescue', value: 'rescue' },
                        { name: 'Reset Password', value: 'resetPassword' },
                        { name: 'Restart', value: 'restart' },
                        { name: 'Shutdown', value: 'shutdown' },
                        { name: 'Start', value: 'start' },
                        { name: 'Stop', value: 'stop' },
                    ],
                    default: 'restart',
                },
                {
                    displayName: 'Root Password / Secret ID',
                    name: 'rootPassword',
                    type: 'string',
                    typeOptions: { password: true },
                    displayOptions: {
                        show: {
                            resource: ['instance'],
                            operation: ['action'],
                            actionName: ['resetPassword', 'rescue'],
                        },
                    },
                    default: '',
                    description: 'Root password (plain-text) or the <code>secretId</code> of the password stored in Contabo Secret Manager.',
                },
                {
                    displayName: 'SSH Key Secret IDs',
                    name: 'rescueSshKeys',
                    type: 'string',
                    displayOptions: {
                        show: {
                            resource: ['instance'],
                            operation: ['action'],
                            actionName: ['rescue', 'resetPassword'],
                        },
                    },
                    default: '',
                    placeholder: '123,456',
                    description: 'Comma-separated list of <code>secretId</code>s of SSH keys stored in Contabo Secret Manager to allow login into the rescue/reset system.',
                },
                {
                    displayName: 'Product ID',
                    name: 'productId',
                    type: 'options',
                    required: true,
                    displayOptions: { show: { resource: ['instance'], operation: ['create'] } },
                    options: [
                        { name: 'VPS 10 NVMe (75 GB NVMe)', value: 'V91' },
                        { name: 'VPS 10 SSD (150 GB SSD)', value: 'V92' },
                        { name: 'VPS 10 Storage (300 GB SSD)', value: 'V93' },
                        { name: 'VPS 20 NVMe (100 GB NVMe)', value: 'V94' },
                        { name: 'VPS 20 SSD (200 GB SSD)', value: 'V95' },
                        { name: 'VPS 20 Storage (400 GB SSD)', value: 'V96' },
                        { name: 'VPS 30 NVMe (200 GB NVMe)', value: 'V97' },
                        { name: 'VPS 30 SSD (400 GB SSD)', value: 'V98' },
                        { name: 'VPS 30 Storage (1000 GB NVMe)', value: 'V99' },
                        { name: 'VPS 40 NVMe (250 GB NVMe)', value: 'V100' },
                        { name: 'VPS 40 SSD (500 GB SSD)', value: 'V101' },
                        { name: 'VPS 40 Storage (1200 GB NVMe)', value: 'V102' },
                        { name: 'VPS 50 NVMe (300 GB NVMe)', value: 'V103' },
                        { name: 'VPS 50 SSD (600 GB SSD)', value: 'V104' },
                        { name: 'VPS 50 Storage (1400 GB SSD)', value: 'V105' },
                        { name: 'VPS 60 NVMe (350 GB NVMe)', value: 'V106' },
                        { name: 'VPS 60 SSD (700 GB SSD)', value: 'V107' },
                        { name: 'VDS S (180 GB NVMe)', value: 'V8' },
                        { name: 'VDS M (240 GB NVMe)', value: 'V9' },
                        { name: 'VDS L (360 GB NVMe)', value: 'V10' },
                        { name: 'VDS XL (480 GB NVMe)', value: 'V11' },
                        { name: 'VDS XXL (720 GB NVMe)', value: 'V16' },
                    ],
                    default: 'V91',
                    description: 'The product type (VPS or VDS plan)',
                },
                {
                    displayName: 'Image Name or ID',
                    name: 'imageId',
                    type: 'options',
                    required: true,
                    typeOptions: { loadOptionsMethod: 'getImages' },
                    displayOptions: { show: { resource: ['instance'], operation: ['create', 'reinstall'] } },
                    default: '',
                    description: 'The OS image ID to install. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                },
                {
                    displayName: 'Region',
                    name: 'region',
                    type: 'options',
                    required: true,
                    displayOptions: { show: { resource: ['instance'], operation: ['create'] } },
                    options: [
                        { name: 'European Union (EU)', value: 'EU' },
                        { name: 'US Central (US-Central)', value: 'US-central' },
                        { name: 'US East (US-East)', value: 'US-east' },
                        { name: 'US West (US-West)', value: 'US-west' },
                        { name: 'Singapore (SIN)', value: 'SIN' },
                        { name: 'United Kingdom (UK)', value: 'UK' },
                        { name: 'Australia (AUS)', value: 'AUS' },
                        { name: 'Japan (JPN)', value: 'JPN' },
                        { name: 'India (IND)', value: 'IND' },
                    ],
                    default: 'EU',
                    description: 'The region where the instance will be created',
                },
                {
                    displayName: 'Display Name',
                    name: 'displayName',
                    type: 'string',
                    required: true,
                    displayOptions: { show: { resource: ['instance'], operation: ['update'] } },
                    default: '',
                    description: 'The display name for the compute instance',
                },
                {
                    displayName: 'Additional Fields',
                    name: 'additionalFields',
                    type: 'collection',
                    placeholder: 'Add Field',
                    default: {},
                    displayOptions: { show: { resource: ['instance'], operation: ['create', 'reinstall'] } },
                    options: [
                        {
                            displayName: 'Default User',
                            name: 'defaultUser',
                            type: 'string',
                            default: 'root',
                            description: 'The default login user created on the instance',
                        },
                        {
                            displayName: 'Display Name',
                            name: 'displayName',
                            type: 'string',
                            default: '',
                            description: 'The friendly name for the instance',
                        },
                        {
                            displayName: 'Root Password',
                            name: 'rootPassword',
                            type: 'string',
                            typeOptions: { password: true },
                            default: '',
                            description: 'Root password. If omitted, one will be auto-generated and emailed.',
                        },
                        {
                            displayName: 'SSH Key Names or IDs',
                            name: 'sshKeys',
                            type: 'multiOptions',
                            typeOptions: { loadOptionsMethod: 'getSecrets' },
                            default: [],
                            description: 'Select SSH keys from your secrets to configure on the instance. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                        },
                        {
                            displayName: 'User Data',
                            name: 'userData',
                            type: 'string',
                            default: '',
                            description: 'Cloud-init user data script (e.g. base64 or plaintext script)',
                        },
                    ],
                },
                {
                    displayName: 'Snapshot ID',
                    name: 'snapshotId',
                    type: 'string',
                    required: true,
                    displayOptions: { show: { resource: ['snapshot'], operation: ['get', 'update', 'delete', 'rollback'] } },
                    default: '',
                    description: 'The unique identifier of the snapshot',
                },
                {
                    displayName: 'Snapshot Name',
                    name: 'snapshotName',
                    type: 'string',
                    required: true,
                    displayOptions: { show: { resource: ['snapshot'], operation: ['create', 'update'] } },
                    default: '',
                    description: 'The name of the snapshot',
                },
                {
                    displayName: 'Snapshot Description',
                    name: 'snapshotDescription',
                    type: 'string',
                    displayOptions: { show: { resource: ['snapshot'], operation: ['create', 'update'] } },
                    default: '',
                    description: 'Optional description of the snapshot',
                },
                {
                    displayName: 'Image Name or ID',
                    name: 'imageIdParam',
                    type: 'options',
                    required: true,
                    typeOptions: { loadOptionsMethod: 'getImages' },
                    displayOptions: { show: { resource: ['image'], operation: ['get', 'update', 'delete'] } },
                    default: '',
                    description: 'The unique identifier of the image. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                },
                {
                    displayName: 'Image Name',
                    name: 'customImageName',
                    type: 'string',
                    required: true,
                    displayOptions: { show: { resource: ['image'], operation: ['create', 'update'] } },
                    default: '',
                    description: 'Name for the custom image',
                },
                {
                    displayName: 'Image URL',
                    name: 'customImageUrl',
                    type: 'string',
                    required: true,
                    displayOptions: { show: { resource: ['image'], operation: ['create'] } },
                    default: '',
                    description: 'URL to download the image from (must be publicly accessible, .qcow2 or .iso format)',
                },
                {
                    displayName: 'OS Type',
                    name: 'customImageOsType',
                    type: 'options',
                    required: true,
                    displayOptions: { show: { resource: ['image'], operation: ['create'] } },
                    options: [
                        { name: 'Linux', value: 'Linux' },
                        { name: 'Windows', value: 'Windows' },
                        { name: 'Other', value: 'Other' },
                    ],
                    default: 'Linux',
                    description: 'Operating system type for the custom image',
                },
                {
                    displayName: 'Object Storage Name or ID',
                    name: 'objectStorageId',
                    type: 'options',
                    required: true,
                    typeOptions: { loadOptionsMethod: 'getObjectStorages' },
                    displayOptions: {
                        show: {
                            resource: ['objectStorage'],
                            operation: ['get', 'update', 'resize', 'cancel'],
                        },
                    },
                    default: '',
                    description: 'The object storage to operate on. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                },
                {
                    displayName: 'Display Name',
                    name: 'objectStorageDisplayName',
                    type: 'string',
                    required: true,
                    displayOptions: { show: { resource: ['objectStorage'], operation: ['update'] } },
                    default: '',
                    description: 'New display name for the object storage',
                },
                {
                    displayName: 'Region',
                    name: 'objectStorageRegion',
                    type: 'options',
                    required: true,
                    displayOptions: { show: { resource: ['objectStorage'], operation: ['create'] } },
                    options: [
                        { name: 'European Union (EU)', value: 'EU' },
                        { name: 'US Central (US-Central)', value: 'US-central' },
                        { name: 'US East (US-East)', value: 'US-east' },
                        { name: 'US West (US-West)', value: 'US-west' },
                        { name: 'Singapore (SIN)', value: 'SIN' },
                    ],
                    default: 'EU',
                    description: 'The region where the object storage will be created',
                },
                {
                    displayName: 'Storage Size (TB)',
                    name: 'objectStorageTotalPurchasedSpaceTB',
                    type: 'number',
                    required: true,
                    typeOptions: { minValue: 1, maxValue: 100 },
                    displayOptions: { show: { resource: ['objectStorage'], operation: ['create', 'resize'] } },
                    default: 1,
                    description: 'Total storage size in terabytes',
                },
                {
                    displayName: 'Auto Scaling',
                    name: 'objectStorageAutoScaling',
                    type: 'boolean',
                    displayOptions: { show: { resource: ['objectStorage'], operation: ['create', 'resize'] } },
                    default: false,
                    description: 'Whether to enable auto-scaling for this object storage',
                },
                {
                    displayName: 'Private Network Name or ID',
                    name: 'privateNetworkId',
                    type: 'options',
                    required: true,
                    typeOptions: { loadOptionsMethod: 'getPrivateNetworks' },
                    displayOptions: {
                        show: {
                            resource: ['privateNetwork'],
                            operation: ['get', 'update', 'delete', 'addInstance', 'removeInstance'],
                        },
                    },
                    default: '',
                    description: 'The private network to operate on. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                },
                {
                    displayName: 'Network Name',
                    name: 'privateNetworkName',
                    type: 'string',
                    required: true,
                    displayOptions: { show: { resource: ['privateNetwork'], operation: ['create', 'update'] } },
                    default: '',
                    description: 'Name for the private network',
                },
                {
                    displayName: 'Region',
                    name: 'privateNetworkRegion',
                    type: 'options',
                    required: true,
                    displayOptions: { show: { resource: ['privateNetwork'], operation: ['create'] } },
                    options: [
                        { name: 'European Union (EU)', value: 'EU' },
                        { name: 'US Central (US-Central)', value: 'US-central' },
                        { name: 'US East (US-East)', value: 'US-east' },
                        { name: 'US West (US-West)', value: 'US-west' },
                        { name: 'Singapore (SIN)', value: 'SIN' },
                    ],
                    default: 'EU',
                    description: 'The region where the private network will be created',
                },
                {
                    displayName: 'Network Description',
                    name: 'privateNetworkDescription',
                    type: 'string',
                    displayOptions: { show: { resource: ['privateNetwork'], operation: ['create', 'update'] } },
                    default: '',
                    description: 'Optional description for the private network',
                },
                {
                    displayName: 'Firewall Name or ID',
                    name: 'firewallId',
                    type: 'options',
                    required: true,
                    typeOptions: { loadOptionsMethod: 'getFirewalls' },
                    displayOptions: {
                        show: {
                            resource: ['firewall'],
                            operation: ['get', 'update', 'delete', 'addInstance', 'removeInstance'],
                        },
                    },
                    default: '',
                    description: 'The firewall to operate on. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                },
                {
                    displayName: 'Firewall Name',
                    name: 'firewallName',
                    type: 'string',
                    required: true,
                    displayOptions: { show: { resource: ['firewall'], operation: ['create', 'update'] } },
                    default: '',
                    description: 'Name for the firewall',
                },
                {
                    displayName: 'Firewall Description',
                    name: 'firewallDescription',
                    type: 'string',
                    displayOptions: { show: { resource: ['firewall'], operation: ['create', 'update'] } },
                    default: '',
                    description: 'Optional description for the firewall',
                },
                {
                    displayName: 'Secret Name or ID',
                    name: 'secretId',
                    type: 'options',
                    required: true,
                    typeOptions: { loadOptionsMethod: 'getSecrets' },
                    displayOptions: { show: { resource: ['secret'], operation: ['get', 'delete'] } },
                    default: '',
                    description: 'The unique identifier of the secret. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                },
                {
                    displayName: 'Secret Name',
                    name: 'secretName',
                    type: 'string',
                    typeOptions: { password: true },
                    required: true,
                    displayOptions: { show: { resource: ['secret'], operation: ['create'] } },
                    default: '',
                    description: 'A descriptive name for the secret',
                },
                {
                    displayName: 'Secret Type',
                    name: 'secretType',
                    type: 'options',
                    required: true,
                    displayOptions: { show: { resource: ['secret'], operation: ['create'] } },
                    options: [
                        { name: 'Password', value: 'password' },
                        { name: 'SSH Key', value: 'ssh' },
                    ],
                    default: 'ssh',
                    description: 'The type of secret',
                },
                {
                    displayName: 'Secret Value',
                    name: 'secretValue',
                    type: 'string',
                    typeOptions: { password: true },
                    required: true,
                    displayOptions: { show: { resource: ['secret'], operation: ['create'] } },
                    default: '',
                    description: 'The secret value (e.g. SSH public key or password)',
                },
                {
                    displayName: 'Tag Name or ID',
                    name: 'tagId',
                    type: 'options',
                    required: true,
                    typeOptions: { loadOptionsMethod: 'getTags' },
                    displayOptions: { show: { resource: ['tag'], operation: ['get', 'update', 'delete'] } },
                    default: '',
                    description: 'The unique identifier of the tag. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                },
                {
                    displayName: 'Tag Name',
                    name: 'tagName',
                    type: 'string',
                    required: true,
                    displayOptions: { show: { resource: ['tag'], operation: ['create', 'update'] } },
                    default: '',
                },
                {
                    displayName: 'Tag Color',
                    name: 'tagColor',
                    type: 'color',
                    displayOptions: { show: { resource: ['tag'], operation: ['create', 'update'] } },
                    default: '#0A78C3',
                    placeholder: '#0A78C3',
                    description: 'Hex color value for the tag display in the control panel',
                },
                {
                    displayName: 'Tag Description',
                    name: 'tagDescription',
                    type: 'string',
                    displayOptions: { show: { resource: ['tag'], operation: ['create', 'update'] } },
                    default: '',
                    description: 'A description for the tag',
                },
                {
                    displayName: 'Return All',
                    name: 'returnAll',
                    type: 'boolean',
                    displayOptions: { show: { operation: ['getAll'] } },
                    default: false,
                    description: 'Whether to return all results or only up to a given limit',
                },
                {
                    displayName: 'Limit',
                    name: 'limit',
                    type: 'number',
                    displayOptions: { show: { operation: ['getAll'], returnAll: [false] } },
                    typeOptions: { minValue: 1, maxValue: 1000 },
                    default: 50,
                    description: 'Max number of results to return',
                },
                {
                    displayName: 'Filters',
                    name: 'filters',
                    type: 'collection',
                    placeholder: 'Add Filter',
                    default: {},
                    displayOptions: { show: { operation: ['getAll'] } },
                    options: [
                        {
                            displayName: 'Name Filter',
                            name: 'name',
                            type: 'string',
                            default: '',
                            displayOptions: {
                                show: {
                                    '/resource': ['instance', 'snapshot', 'image', 'secret', 'tag', 'privateNetwork', 'firewall'],
                                },
                            },
                            description: 'Substring match for filtering by name',
                        },
                        {
                            displayName: 'Standard Image',
                            name: 'standardImage',
                            type: 'boolean',
                            default: true,
                            displayOptions: { show: { '/resource': ['image'] } },
                            description: 'Whether standard images should be returned (true) or custom images (false)',
                        },
                        {
                            displayName: 'Secret Type',
                            name: 'type',
                            type: 'options',
                            options: [
                                { name: 'Password', value: 'password' },
                                { name: 'SSH Key', value: 'ssh' },
                            ],
                            default: 'ssh',
                            displayOptions: { show: { '/resource': ['secret'] } },
                            description: 'Filter secrets by type',
                        },
                    ],
                },
                {
                    displayName: 'Custom Request ID',
                    name: 'customRequestId',
                    type: 'string',
                    default: '',
                    placeholder: 'Leave blank to generate automatically',
                    description: 'Optional UUIDv4 request identifier. If left blank, a random UUIDv4 is auto-generated.',
                },
            ],
            usableAsTool: true,
        };
        this.methods = {
            loadOptions: {
                async getImages() {
                    const returnData = [];
                    try {
                        const token = await fetchAccessToken(this);
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: 'https://api.contabo.com/v1/compute/images',
                            headers: buildHeaders(token),
                        });
                        if (response === null || response === void 0 ? void 0 : response.data) {
                            for (const item of response.data) {
                                returnData.push({
                                    name: `${item.name} (${item.standardImage ? 'Standard' : 'Custom'})`,
                                    value: item.imageId,
                                });
                            }
                        }
                    }
                    catch (error) { }
                    return returnData;
                },
                async getInstances() {
                    const returnData = [];
                    try {
                        const token = await fetchAccessToken(this);
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: 'https://api.contabo.com/v1/compute/instances',
                            headers: buildHeaders(token),
                        });
                        if (response === null || response === void 0 ? void 0 : response.data) {
                            for (const item of response.data) {
                                returnData.push({
                                    name: `${item.displayName} (ID: ${item.instanceId})`,
                                    value: item.instanceId,
                                });
                            }
                        }
                    }
                    catch (error) { }
                    return returnData;
                },
                async getSecrets() {
                    const returnData = [];
                    try {
                        const token = await fetchAccessToken(this);
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: 'https://api.contabo.com/v1/secrets',
                            headers: buildHeaders(token),
                        });
                        if (response === null || response === void 0 ? void 0 : response.data) {
                            for (const item of response.data) {
                                returnData.push({
                                    name: `${item.name} (${item.type})`,
                                    value: item.secretId,
                                });
                            }
                        }
                    }
                    catch (error) { }
                    return returnData;
                },
                async getTags() {
                    const returnData = [];
                    try {
                        const token = await fetchAccessToken(this);
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: 'https://api.contabo.com/v1/tags',
                            headers: buildHeaders(token),
                        });
                        if (response === null || response === void 0 ? void 0 : response.data) {
                            for (const item of response.data) {
                                returnData.push({ name: item.name, value: item.tagId });
                            }
                        }
                    }
                    catch (error) { }
                    return returnData;
                },
                async getObjectStorages() {
                    const returnData = [];
                    try {
                        const token = await fetchAccessToken(this);
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: 'https://api.contabo.com/v1/object-storages',
                            headers: buildHeaders(token),
                        });
                        if (response === null || response === void 0 ? void 0 : response.data) {
                            for (const item of response.data) {
                                returnData.push({
                                    name: `${item.displayName || item.objectStorageId} (${item.region})`,
                                    value: item.objectStorageId,
                                });
                            }
                        }
                    }
                    catch (error) { }
                    return returnData;
                },
                async getPrivateNetworks() {
                    const returnData = [];
                    try {
                        const token = await fetchAccessToken(this);
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: 'https://api.contabo.com/v1/private-networks',
                            headers: buildHeaders(token),
                        });
                        if (response === null || response === void 0 ? void 0 : response.data) {
                            for (const item of response.data) {
                                returnData.push({
                                    name: `${item.name} (ID: ${item.privateNetworkId})`,
                                    value: item.privateNetworkId,
                                });
                            }
                        }
                    }
                    catch (error) { }
                    return returnData;
                },
                async getFirewalls() {
                    const returnData = [];
                    try {
                        const token = await fetchAccessToken(this);
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: 'https://api.contabo.com/v1/firewalls',
                            headers: buildHeaders(token),
                        });
                        if (response === null || response === void 0 ? void 0 : response.data) {
                            for (const item of response.data) {
                                returnData.push({
                                    name: `${item.name} (ID: ${item.firewallId})`,
                                    value: item.firewallId,
                                });
                            }
                        }
                    }
                    catch (error) { }
                    return returnData;
                },
            },
        };
    }
    async execute() {
        const items = this.getInputData();
        const returnData = [];
        let accessToken;
        for (let i = 0; i < items.length; i++) {
            try {
                const resource = this.getNodeParameter('resource', i);
                const operation = this.getNodeParameter('operation', i);
                if (!accessToken) {
                    accessToken = await fetchAccessToken(this);
                }
                const customRequestId = this.getNodeParameter('customRequestId', i, '');
                const headers = buildHeaders(accessToken, customRequestId || undefined);
                let responseData;
                if (resource === 'instance') {
                    if (operation === 'getAll') {
                        const returnAll = this.getNodeParameter('returnAll', i);
                        const limit = returnAll ? Infinity : this.getNodeParameter('limit', i);
                        const filters = this.getNodeParameter('filters', i, {});
                        const qs = {};
                        if (filters.name)
                            qs.name = filters.name;
                        responseData = await makePaginatedRequest.call(this, 'GET', '/v1/compute/instances', qs, headers, limit);
                    }
                    else if (operation === 'get') {
                        const instanceId = toNumber(this.getNodeParameter('instanceId', i));
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: `https://api.contabo.com/v1/compute/instances/${instanceId}`,
                            headers,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'create') {
                        const productId = this.getNodeParameter('productId', i);
                        const imageId = this.getNodeParameter('imageId', i);
                        const region = this.getNodeParameter('region', i);
                        const additionalFields = this.getNodeParameter('additionalFields', i, {});
                        const body = { productId, imageId, region };
                        if (additionalFields.displayName)
                            body.displayName = additionalFields.displayName;
                        if (additionalFields.rootPassword) {
                            const secretId = await resolveSecretPassword.call(this, additionalFields.rootPassword, headers);
                            if (secretId !== null)
                                body.rootPassword = secretId;
                        }
                        if (additionalFields.defaultUser)
                            body.defaultUser = additionalFields.defaultUser;
                        if (additionalFields.userData)
                            body.userData = additionalFields.userData;
                        if (additionalFields.sshKeys) {
                            body.sshKeys = Array.isArray(additionalFields.sshKeys)
                                ? additionalFields.sshKeys.map((id) => toNumber(id)).filter((n) => !isNaN(n))
                                : additionalFields.sshKeys.split(',').map((id) => toNumber(id.trim())).filter((n) => !isNaN(n));
                        }
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: 'https://api.contabo.com/v1/compute/instances',
                            headers,
                            body,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'update') {
                        const instanceId = toNumber(this.getNodeParameter('instanceId', i));
                        const displayName = this.getNodeParameter('displayName', i);
                        const response = await this.helpers.httpRequest({
                            method: 'PATCH',
                            url: `https://api.contabo.com/v1/compute/instances/${instanceId}`,
                            headers,
                            body: { displayName },
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'reinstall') {
                        const instanceId = toNumber(this.getNodeParameter('instanceId', i));
                        const imageId = this.getNodeParameter('imageId', i);
                        const additionalFields = this.getNodeParameter('additionalFields', i, {});
                        const body = { imageId };
                        if (additionalFields.rootPassword) {
                            const secretId = await resolveSecretPassword.call(this, additionalFields.rootPassword, headers);
                            if (secretId !== null)
                                body.rootPassword = secretId;
                        }
                        if (additionalFields.defaultUser)
                            body.defaultUser = additionalFields.defaultUser;
                        if (additionalFields.userData)
                            body.userData = additionalFields.userData;
                        if (additionalFields.sshKeys) {
                            body.sshKeys = Array.isArray(additionalFields.sshKeys)
                                ? additionalFields.sshKeys.map((id) => toNumber(id)).filter((n) => !isNaN(n))
                                : additionalFields.sshKeys.split(',').map((id) => toNumber(id.trim())).filter((n) => !isNaN(n));
                        }
                        const response = await this.helpers.httpRequest({
                            method: 'PUT',
                            url: `https://api.contabo.com/v1/compute/instances/${instanceId}`,
                            headers,
                            body,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'action') {
                        const instanceId = toNumber(this.getNodeParameter('instanceId', i));
                        const actionName = this.getNodeParameter('actionName', i);
                        const body = {};
                        let hasBody = false;
                        if (actionName === 'resetPassword' || actionName === 'rescue') {
                            const rootPasswordInput = this.getNodeParameter('rootPassword', i);
                            const secretId = await resolveSecretPassword.call(this, rootPasswordInput, headers);
                            if (secretId !== null) {
                                body.rootPassword = secretId;
                                hasBody = true;
                            }
                            const sshKeysRaw = this.getNodeParameter('rescueSshKeys', i, '');
                            if (sshKeysRaw) {
                                const sshKeyIds = sshKeysRaw.split(',').map((id) => toNumber(id.trim())).filter((n) => !isNaN(n) && n > 0);
                                if (sshKeyIds.length > 0) {
                                    body.sshKeys = sshKeyIds;
                                    hasBody = true;
                                }
                            }
                        }
                        const requestHeaders = { ...headers };
                        if (!hasBody) {
                            delete requestHeaders['Content-Type'];
                        }
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: `https://api.contabo.com/v1/compute/instances/${instanceId}/actions/${actionName}`,
                            headers: requestHeaders,
                            body: hasBody ? body : undefined,
                        });
                        responseData = response.data;
                    }
                }
                else if (resource === 'snapshot') {
                    const instanceId = toNumber(this.getNodeParameter('instanceId', i));
                    if (operation === 'getAll') {
                        const returnAll = this.getNodeParameter('returnAll', i);
                        const limit = returnAll ? Infinity : this.getNodeParameter('limit', i);
                        const filters = this.getNodeParameter('filters', i, {});
                        const qs = {};
                        if (filters.name)
                            qs.name = filters.name;
                        responseData = await makePaginatedRequest.call(this, 'GET', `/v1/compute/instances/${instanceId}/snapshots`, qs, headers, limit);
                    }
                    else if (operation === 'get') {
                        const snapshotId = this.getNodeParameter('snapshotId', i);
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: `https://api.contabo.com/v1/compute/instances/${instanceId}/snapshots/${snapshotId}`,
                            headers,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'create') {
                        const name = this.getNodeParameter('snapshotName', i);
                        const description = this.getNodeParameter('snapshotDescription', i, '');
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: `https://api.contabo.com/v1/compute/instances/${instanceId}/snapshots`,
                            headers,
                            body: { name, description },
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'update') {
                        const snapshotId = this.getNodeParameter('snapshotId', i);
                        const name = this.getNodeParameter('snapshotName', i);
                        const description = this.getNodeParameter('snapshotDescription', i, '');
                        const response = await this.helpers.httpRequest({
                            method: 'PATCH',
                            url: `https://api.contabo.com/v1/compute/instances/${instanceId}/snapshots/${snapshotId}`,
                            headers,
                            body: { name, description },
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'delete') {
                        const snapshotId = this.getNodeParameter('snapshotId', i);
                        const requestHeaders = { ...headers };
                        delete requestHeaders['Content-Type'];
                        await this.helpers.httpRequest({
                            method: 'DELETE',
                            url: `https://api.contabo.com/v1/compute/instances/${instanceId}/snapshots/${snapshotId}`,
                            headers: requestHeaders,
                        });
                        responseData = { success: true };
                    }
                    else if (operation === 'rollback') {
                        const snapshotId = this.getNodeParameter('snapshotId', i);
                        const requestHeaders = { ...headers };
                        delete requestHeaders['Content-Type'];
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: `https://api.contabo.com/v1/compute/instances/${instanceId}/snapshots/${snapshotId}/rollback`,
                            headers: requestHeaders,
                        });
                        responseData = response.data || { success: true };
                    }
                }
                else if (resource === 'image') {
                    if (operation === 'getAll') {
                        const returnAll = this.getNodeParameter('returnAll', i);
                        const limit = returnAll ? Infinity : this.getNodeParameter('limit', i);
                        const filters = this.getNodeParameter('filters', i, {});
                        const qs = {};
                        if (filters.name)
                            qs.name = filters.name;
                        if (filters.standardImage !== undefined)
                            qs.standardImage = filters.standardImage;
                        responseData = await makePaginatedRequest.call(this, 'GET', '/v1/compute/images', qs, headers, limit);
                    }
                    else if (operation === 'get') {
                        const imageId = this.getNodeParameter('imageIdParam', i);
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: `https://api.contabo.com/v1/compute/images/${imageId}`,
                            headers,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'create') {
                        const name = this.getNodeParameter('customImageName', i);
                        const url = this.getNodeParameter('customImageUrl', i);
                        const osType = this.getNodeParameter('customImageOsType', i);
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: 'https://api.contabo.com/v1/compute/images',
                            headers,
                            body: { name, url, osType },
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'update') {
                        const imageId = this.getNodeParameter('imageIdParam', i);
                        const name = this.getNodeParameter('customImageName', i);
                        const response = await this.helpers.httpRequest({
                            method: 'PATCH',
                            url: `https://api.contabo.com/v1/compute/images/${imageId}`,
                            headers,
                            body: { name },
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'delete') {
                        const imageId = this.getNodeParameter('imageIdParam', i);
                        await this.helpers.httpRequest({
                            method: 'DELETE',
                            url: `https://api.contabo.com/v1/compute/images/${imageId}`,
                            headers,
                        });
                        responseData = { success: true };
                    }
                }
                else if (resource === 'objectStorage') {
                    if (operation === 'getAll') {
                        const returnAll = this.getNodeParameter('returnAll', i);
                        const limit = returnAll ? Infinity : this.getNodeParameter('limit', i);
                        responseData = await makePaginatedRequest.call(this, 'GET', '/v1/object-storages', {}, headers, limit);
                    }
                    else if (operation === 'get') {
                        const objectStorageId = this.getNodeParameter('objectStorageId', i);
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: `https://api.contabo.com/v1/object-storages/${objectStorageId}`,
                            headers,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'create') {
                        const region = this.getNodeParameter('objectStorageRegion', i);
                        const totalPurchasedSpaceTB = this.getNodeParameter('objectStorageTotalPurchasedSpaceTB', i);
                        const autoScaling = this.getNodeParameter('objectStorageAutoScaling', i);
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: 'https://api.contabo.com/v1/object-storages',
                            headers,
                            body: {
                                region,
                                totalPurchasedSpaceTB,
                                autoScaling: { enabled: autoScaling },
                            },
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'update') {
                        const objectStorageId = this.getNodeParameter('objectStorageId', i);
                        const displayName = this.getNodeParameter('objectStorageDisplayName', i);
                        const response = await this.helpers.httpRequest({
                            method: 'PATCH',
                            url: `https://api.contabo.com/v1/object-storages/${objectStorageId}`,
                            headers,
                            body: { displayName },
                        });
                        responseData = response.data || { success: true };
                    }
                    else if (operation === 'resize') {
                        const objectStorageId = this.getNodeParameter('objectStorageId', i);
                        const totalPurchasedSpaceTB = this.getNodeParameter('objectStorageTotalPurchasedSpaceTB', i);
                        const autoScaling = this.getNodeParameter('objectStorageAutoScaling', i);
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: `https://api.contabo.com/v1/object-storages/${objectStorageId}/resize`,
                            headers,
                            body: {
                                totalPurchasedSpaceTB,
                                autoScaling: { enabled: autoScaling },
                            },
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'cancel') {
                        const objectStorageId = this.getNodeParameter('objectStorageId', i);
                        const requestHeaders = { ...headers };
                        delete requestHeaders['Content-Type'];
                        await this.helpers.httpRequest({
                            method: 'PATCH',
                            url: `https://api.contabo.com/v1/object-storages/${objectStorageId}/cancel`,
                            headers: requestHeaders,
                        });
                        responseData = { success: true };
                    }
                }
                else if (resource === 'privateNetwork') {
                    if (operation === 'getAll') {
                        const returnAll = this.getNodeParameter('returnAll', i);
                        const limit = returnAll ? Infinity : this.getNodeParameter('limit', i);
                        const filters = this.getNodeParameter('filters', i, {});
                        const qs = {};
                        if (filters.name)
                            qs.name = filters.name;
                        responseData = await makePaginatedRequest.call(this, 'GET', '/v1/private-networks', qs, headers, limit);
                    }
                    else if (operation === 'get') {
                        const privateNetworkId = this.getNodeParameter('privateNetworkId', i);
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: `https://api.contabo.com/v1/private-networks/${privateNetworkId}`,
                            headers,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'create') {
                        const name = this.getNodeParameter('privateNetworkName', i);
                        const region = this.getNodeParameter('privateNetworkRegion', i);
                        const description = this.getNodeParameter('privateNetworkDescription', i, '');
                        const body = { name, region };
                        if (description)
                            body.description = description;
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: 'https://api.contabo.com/v1/private-networks',
                            headers,
                            body,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'update') {
                        const privateNetworkId = this.getNodeParameter('privateNetworkId', i);
                        const name = this.getNodeParameter('privateNetworkName', i);
                        const description = this.getNodeParameter('privateNetworkDescription', i, '');
                        const body = { name };
                        if (description)
                            body.description = description;
                        const response = await this.helpers.httpRequest({
                            method: 'PATCH',
                            url: `https://api.contabo.com/v1/private-networks/${privateNetworkId}`,
                            headers,
                            body,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'delete') {
                        const privateNetworkId = this.getNodeParameter('privateNetworkId', i);
                        await this.helpers.httpRequest({
                            method: 'DELETE',
                            url: `https://api.contabo.com/v1/private-networks/${privateNetworkId}`,
                            headers,
                        });
                        responseData = { success: true };
                    }
                    else if (operation === 'addInstance') {
                        const privateNetworkId = this.getNodeParameter('privateNetworkId', i);
                        const instanceId = toNumber(this.getNodeParameter('memberInstanceId', i));
                        const requestHeaders = { ...headers };
                        delete requestHeaders['Content-Type'];
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: `https://api.contabo.com/v1/private-networks/${privateNetworkId}/instances/${instanceId}`,
                            headers: requestHeaders,
                        });
                        responseData = response.data || { success: true };
                    }
                    else if (operation === 'removeInstance') {
                        const privateNetworkId = this.getNodeParameter('privateNetworkId', i);
                        const instanceId = toNumber(this.getNodeParameter('memberInstanceId', i));
                        await this.helpers.httpRequest({
                            method: 'DELETE',
                            url: `https://api.contabo.com/v1/private-networks/${privateNetworkId}/instances/${instanceId}`,
                            headers,
                        });
                        responseData = { success: true };
                    }
                }
                else if (resource === 'firewall') {
                    if (operation === 'getAll') {
                        const returnAll = this.getNodeParameter('returnAll', i);
                        const limit = returnAll ? Infinity : this.getNodeParameter('limit', i);
                        const filters = this.getNodeParameter('filters', i, {});
                        const qs = {};
                        if (filters.name)
                            qs.name = filters.name;
                        responseData = await makePaginatedRequest.call(this, 'GET', '/v1/firewalls', qs, headers, limit);
                    }
                    else if (operation === 'get') {
                        const firewallId = this.getNodeParameter('firewallId', i);
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: `https://api.contabo.com/v1/firewalls/${firewallId}`,
                            headers,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'create') {
                        const name = this.getNodeParameter('firewallName', i);
                        const description = this.getNodeParameter('firewallDescription', i, '');
                        const body = { name };
                        if (description)
                            body.description = description;
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: 'https://api.contabo.com/v1/firewalls',
                            headers,
                            body,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'update') {
                        const firewallId = this.getNodeParameter('firewallId', i);
                        const name = this.getNodeParameter('firewallName', i);
                        const description = this.getNodeParameter('firewallDescription', i, '');
                        const body = { name };
                        if (description)
                            body.description = description;
                        const response = await this.helpers.httpRequest({
                            method: 'PATCH',
                            url: `https://api.contabo.com/v1/firewalls/${firewallId}`,
                            headers,
                            body,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'delete') {
                        const firewallId = this.getNodeParameter('firewallId', i);
                        await this.helpers.httpRequest({
                            method: 'DELETE',
                            url: `https://api.contabo.com/v1/firewalls/${firewallId}`,
                            headers,
                        });
                        responseData = { success: true };
                    }
                    else if (operation === 'addInstance') {
                        const firewallId = this.getNodeParameter('firewallId', i);
                        const instanceId = toNumber(this.getNodeParameter('memberInstanceId', i));
                        const requestHeaders = { ...headers };
                        delete requestHeaders['Content-Type'];
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: `https://api.contabo.com/v1/firewalls/${firewallId}/instances/${instanceId}`,
                            headers: requestHeaders,
                        });
                        responseData = response.data || { success: true };
                    }
                    else if (operation === 'removeInstance') {
                        const firewallId = this.getNodeParameter('firewallId', i);
                        const instanceId = toNumber(this.getNodeParameter('memberInstanceId', i));
                        await this.helpers.httpRequest({
                            method: 'DELETE',
                            url: `https://api.contabo.com/v1/firewalls/${firewallId}/instances/${instanceId}`,
                            headers,
                        });
                        responseData = { success: true };
                    }
                }
                else if (resource === 'secret') {
                    if (operation === 'getAll') {
                        const returnAll = this.getNodeParameter('returnAll', i);
                        const limit = returnAll ? Infinity : this.getNodeParameter('limit', i);
                        const filters = this.getNodeParameter('filters', i, {});
                        const qs = {};
                        if (filters.name)
                            qs.name = filters.name;
                        if (filters.type)
                            qs.type = filters.type;
                        responseData = await makePaginatedRequest.call(this, 'GET', '/v1/secrets', qs, headers, limit);
                    }
                    else if (operation === 'get') {
                        const secretId = toNumber(this.getNodeParameter('secretId', i));
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: `https://api.contabo.com/v1/secrets/${secretId}`,
                            headers,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'create') {
                        const name = this.getNodeParameter('secretName', i);
                        const type = this.getNodeParameter('secretType', i);
                        const value = this.getNodeParameter('secretValue', i);
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: 'https://api.contabo.com/v1/secrets',
                            headers,
                            body: { name, type, value },
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'delete') {
                        const secretId = toNumber(this.getNodeParameter('secretId', i));
                        await this.helpers.httpRequest({
                            method: 'DELETE',
                            url: `https://api.contabo.com/v1/secrets/${secretId}`,
                            headers,
                        });
                        responseData = { success: true };
                    }
                }
                else if (resource === 'tag') {
                    if (operation === 'getAll') {
                        const returnAll = this.getNodeParameter('returnAll', i);
                        const limit = returnAll ? Infinity : this.getNodeParameter('limit', i);
                        const filters = this.getNodeParameter('filters', i, {});
                        const qs = {};
                        if (filters.name)
                            qs.name = filters.name;
                        responseData = await makePaginatedRequest.call(this, 'GET', '/v1/tags', qs, headers, limit);
                    }
                    else if (operation === 'get') {
                        const tagId = toNumber(this.getNodeParameter('tagId', i));
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: `https://api.contabo.com/v1/tags/${tagId}`,
                            headers,
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'create') {
                        const name = this.getNodeParameter('tagName', i);
                        const color = this.getNodeParameter('tagColor', i, '#0A78C3');
                        const description = this.getNodeParameter('tagDescription', i, '');
                        const response = await this.helpers.httpRequest({
                            method: 'POST',
                            url: 'https://api.contabo.com/v1/tags',
                            headers,
                            body: { name, color, description },
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'update') {
                        const tagId = toNumber(this.getNodeParameter('tagId', i));
                        const name = this.getNodeParameter('tagName', i);
                        const color = this.getNodeParameter('tagColor', i, '#0A78C3');
                        const description = this.getNodeParameter('tagDescription', i, '');
                        const response = await this.helpers.httpRequest({
                            method: 'PATCH',
                            url: `https://api.contabo.com/v1/tags/${tagId}`,
                            headers,
                            body: { name, color, description },
                        });
                        responseData = response.data;
                    }
                    else if (operation === 'delete') {
                        const tagId = toNumber(this.getNodeParameter('tagId', i));
                        await this.helpers.httpRequest({
                            method: 'DELETE',
                            url: `https://api.contabo.com/v1/tags/${tagId}`,
                            headers,
                        });
                        responseData = { success: true };
                    }
                }
                else if (resource === 'vnc') {
                    if (operation === 'get') {
                        const instanceId = toNumber(this.getNodeParameter('instanceId', i));
                        const response = await this.helpers.httpRequest({
                            method: 'GET',
                            url: `https://api.contabo.com/v1/compute/instances/${instanceId}/vnc`,
                            headers,
                        });
                        responseData = response.data;
                    }
                }
                if (Array.isArray(responseData)) {
                    const executionData = this.helpers.returnJsonArray(responseData);
                    for (const execItem of executionData) {
                        execItem.pairedItem = { item: i };
                        returnData.push(execItem);
                    }
                }
                else {
                    returnData.push({
                        json: responseData || { success: true },
                        pairedItem: { item: i },
                    });
                }
            }
            catch (error) {
                if (this.continueOnFail()) {
                    returnData.push({
                        json: { error: error.message },
                        pairedItem: { item: i },
                    });
                    continue;
                }
                throw new n8n_workflow_1.NodeApiError(this.getNode(), error);
            }
        }
        return [returnData];
    }
}
exports.Contabo = Contabo;
//# sourceMappingURL=Contabo.node.js.map