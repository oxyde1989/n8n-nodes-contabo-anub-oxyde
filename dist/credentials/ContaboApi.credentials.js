"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContaboApi = void 0;
class ContaboApi {
    constructor() {
        this.name = 'contaboApi';
        this.displayName = 'Contabo API';
        this.documentationUrl = 'https://api.contabo.com';
        this.icon = 'file:contabo.svg';
        this.properties = [
            {
                displayName: 'Client ID',
                name: 'clientId',
                type: 'string',
                default: '',
                required: true,
                description: 'The ClientId from the Contabo Customer Control Panel API details section.',
            },
            {
                displayName: 'Client Secret',
                name: 'clientSecret',
                type: 'string',
                typeOptions: {
                    password: true,
                },
                default: '',
                required: true,
                description: 'The ClientSecret from the Contabo Customer Control Panel API details section.',
            },
            {
                displayName: 'API User',
                name: 'apiUser',
                type: 'string',
                default: '',
                required: true,
                description: 'Your Contabo API User (typically your email address used to log into the Customer Control Panel).',
            },
            {
                displayName: 'API Password',
                name: 'apiPassword',
                type: 'string',
                typeOptions: {
                    password: true,
                },
                default: '',
                required: true,
                description: 'The API password set in the Contabo Customer Control Panel API details section.',
            },
        ];
    }
}
exports.ContaboApi = ContaboApi;
//# sourceMappingURL=ContaboApi.credentials.js.map