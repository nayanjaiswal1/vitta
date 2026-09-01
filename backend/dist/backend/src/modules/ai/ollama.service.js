"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var OllamaService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OllamaService = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = __importDefault(require("axios"));
let OllamaService = OllamaService_1 = class OllamaService {
    constructor() {
        this.logger = new common_1.Logger(OllamaService_1.name);
        this.client = axios_1.default.create({
            baseURL: 'http://localhost:11434',
            timeout: 60000,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }
    configureClient(baseURL, timeout = 60000) {
        this.client = axios_1.default.create({
            baseURL,
            timeout,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }
    async generate(request) {
        try {
            const response = await this.client.post('/api/generate', {
                model: request.model,
                prompt: request.prompt,
                system: request.system,
                options: {
                    temperature: request.temperature || 0.7,
                    num_predict: request.max_tokens || 500,
                },
                stream: false,
            });
            return response.data.response;
        }
        catch (error) {
            this.logger.error('Ollama generate failed', error);
            throw new Error(`Ollama generation failed: ${error.message}`);
        }
    }
    async chat(request) {
        try {
            const response = await this.client.post('/api/chat', {
                model: request.model,
                messages: request.messages,
                options: {
                    temperature: request.temperature || 0.7,
                },
                stream: false,
            });
            return response.data.message.content;
        }
        catch (error) {
            this.logger.error('Ollama chat failed', error);
            throw new Error(`Ollama chat failed: ${error.message}`);
        }
    }
    async extractTransactionData(model, emailContent) {
        const systemPrompt = `You are an expert at extracting financial transaction data from emails.
Extract transaction information and return a JSON object with the following structure:
{
  "transactions": [
    {
      "amount": number,
      "currency": "USD" | "INR" | "EUR" etc,
      "date": "YYYY-MM-DD",
      "description": "string",
      "merchant": "string",
      "type": "income" | "expense",
      "confidence": number (0-1)
    }
  ],
  "orders": [
    {
      "orderId": "string",
      "amount": number,
      "items": ["string"],
      "trackingNumber": "string" (optional)
    }
  ]
}

If no transaction or order data is found, return empty arrays.
Only return valid JSON, no markdown or extra text.`;
        const userPrompt = `Extract transaction and order data from this email:

From: ${emailContent.from}
Subject: ${emailContent.subject}

Body:
${emailContent.body}`;
        try {
            const response = await this.chat({
                model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                temperature: 0.3,
            });
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
            this.logger.warn('No valid JSON found in Ollama response');
            return { transactions: [], orders: [] };
        }
        catch (error) {
            this.logger.error('Failed to extract transaction data with Ollama', error);
            return { transactions: [], orders: [] };
        }
    }
    async healthCheck() {
        try {
            const response = await this.client.get('/api/tags');
            return response.status === 200;
        }
        catch (error) {
            this.logger.error('Ollama health check failed', error);
            return false;
        }
    }
    async listModels() {
        try {
            const response = await this.client.get('/api/tags');
            return response.data.models.map((m) => m.name);
        }
        catch (error) {
            this.logger.error('Failed to list Ollama models', error);
            return [];
        }
    }
    async pullModel(modelName) {
        try {
            await this.client.post('/api/pull', {
                name: modelName,
                stream: false,
            });
            return true;
        }
        catch (error) {
            this.logger.error(`Failed to pull Ollama model: ${modelName}`, error);
            return false;
        }
    }
};
exports.OllamaService = OllamaService;
exports.OllamaService = OllamaService = OllamaService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], OllamaService);
//# sourceMappingURL=ollama.service.js.map