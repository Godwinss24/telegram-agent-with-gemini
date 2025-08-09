/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { GoogleGenAI, Type } from '@google/genai';
import {
  HttpStatus,
  Inject,
  Injectable,
  InternalServerErrorException,
  Scope,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiResponse } from 'apps/workflow/src/shared/interfaces/aResponse';
import { createApiResponse } from 'apps/workflow/src/shared/utilities/apiResponse';
import { CreateTodoDto } from 'apps/workflow/src/todo/dto/create-todo.dto';
import { firstValueFrom } from 'rxjs';
import * as dotenv from 'dotenv';
import { ConfigService } from '@nestjs/config';
dotenv.config();

@Injectable({scope: Scope.REQUEST}) // A new instance of this provider should be created on every request because of the messages array.
export class GatewayService {
  private isConnected = false;

  private ai: GoogleGenAI;

  constructor(@Inject('TODO_SERVICE') private todoClient: ClientProxy, private configService:ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_KEY');
    if (!apiKey) {
      throw new InternalServerErrorException();
    }
    this.ai = new GoogleGenAI({ apiKey: apiKey });
  }

  private messages = [] as any[];

  private createTodoFunctionDeclaration = {
    name: 'create-todo',
    description: 'Creates a new todo for a specific Telegram user',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'The title or description of the todo item',
        },
      },
      required: ['title'],
    },
  };

  private findTodosFunctionDeclaration = {
    name: 'find-todo',
    description: 'Finds all todos that are not yet completed',
  };

  private markTodoasReadFunctionDeclaration = {
    name: 'read-todo',
    description: `Marks a todo as read when the user confirms they have completed it.
    The AI should infer the todo title from the user's message if possible.
    Example: If the user says "I bought the mouse", match it to the todo titled "buy mouse" and mark it as read.`,
    parameters: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: `The exact title of the todo item to mark as read. 
          If the user uses a phrase meaning they completed it (e.g., "I bought the mouse"),
          extract or match the todo title from that phrase.`,
        },
      },
      required: ['title'],
    },
  };

  getHello(): string {
    return 'Hello World!';
  }

  private async ensureConnected() {
    if (!this.isConnected) {
      await this.todoClient.connect();

      this.isConnected = true;
    }
  }

  async createTodo(createUserApiDto: CreateTodoDto) {
    if (!createUserApiDto.title) {
      this.messages.push({
        role: 'user',
        parts: [
          {
            functionResponse: {
              name: 'create-todo',
              response: {
                output: JSON.stringify({
                  status: 'cannot create todo without a title',
                  errorMessage: 'Provide title',
                }),
              },
            },
          },
        ],
      });
      return this.promptGemini(); // return so caller gets response
    }

    if (!createUserApiDto.telegramUserId) {
      this.messages.push({
        role: 'user',
        parts: [
          {
            functionResponse: {
              name: 'create-todo',
              response: {
                output: JSON.stringify({
                  status: 'cannot create todo without your id',
                  errorMessage: 'Provide telegram user id',
                }),
              },
            },
          },
        ],
      });
      return this.promptGemini(); // return so caller gets response
    }

    await this.ensureConnected();

    await firstValueFrom<ApiResponse<string | null>>(
      this.todoClient.send({ cmd: 'create_todo' }, createUserApiDto),
    );

    this.messages.push({
      role: 'user',
      parts: [
        {
          functionResponse: {
            name: 'create-todo',
            response: {
              output: JSON.stringify({
                status: 'Success',
                message: `Todo has been created with title ${createUserApiDto.title}`,
              }),
            },
          },
        },
      ],
    });

    return this.promptGemini(); // ✅ return final Gemini-generated response
  }

  async findMyTodos(telegramUserId: string) {
    await this.ensureConnected();

    const response = await firstValueFrom<ApiResponse<string[] | null>>(
      this.todoClient.send({ cmd: 'find_all_my_todos' }, telegramUserId),
    );

    const todos = response.data || [];
    const status = todos.length > 0 ? 'Success' : 'No Todos Found';
    const message =
      todos.length > 0
        ? `Fetched ${todos.length} incomplete todo${todos.length > 1 ? 's' : ''}.`
        : 'You have no incomplete todos.';

    this.messages.push({
      role: 'user',
      parts: [
        {
          functionResponse: {
            name: 'find-todo',
            response: {
              output: JSON.stringify({
                status,
                message,
                count: todos.length,
                todos, // ✅ return the real array here
              }),
            },
          },
        },
      ],
    });

    return this.promptGemini();
  }

  async markAsRead(payload: { telegramUserId: string; title: string }) {
    if (!payload.title) {
      this.messages.push({
        role: 'user',
        parts: [
          {
            functionResponse: {
              name: 'read-todo',
              response: {
                output: JSON.stringify({
                  status: 'cannot mark todo as read without a title',
                  errorMessage: 'Provide title',
                }),
              },
            },
          },
        ],
      });
      return this.promptGemini(); // return so caller gets response
    }
    await this.ensureConnected();

    const response = await firstValueFrom<ApiResponse<string[] | null>>(
      this.todoClient.send({ cmd: 'mark_todo_as_read_using_title' }, payload),
    );

    this.messages.push({
      role: 'user',
      parts: [
        {
          functionResponse: {
            name: 'read-todo',
            response: {
              output: JSON.stringify({
                staus: response.status,
                message: response.message,
              }),
            },
          },
        },
      ],
    });

    return this.promptGemini();
  }

  async promptGemini(payload?: { message: string; telegramUserId: string }) {
    if (payload?.message) {
      this.messages = [
        { role: 'user', parts: [{ text: payload.message }] },
      ] as any[];
    }

    /**Send request with function declarations and messages array */
    const response = await this.ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: this.messages,
      config: {
        tools: [
          {
            functionDeclarations: [
              this.createTodoFunctionDeclaration,
              this.findTodosFunctionDeclaration,
              this.markTodoasReadFunctionDeclaration,
            ],
          },
        ],
      },
    });
    if (response.text) {
      this.messages.push({
        role: 'model',
        parts: [{ text: response.text }],
      });
    }
    const functionCalls = response.functionCalls;
    if (functionCalls && functionCalls.length > 0) {
      /**Get the function, the LLM said we should call.
       * This assumes that we need it to only call function.
       */
      const functionCall = response.functionCalls[0];

      switch (functionCall.name) {
        case 'create-todo': {
          this.messages.push({
            role: 'model',
            parts: [{ functionCall }],
          });

          const createUserApiDto: CreateTodoDto = {
            telegramUserId: payload?.telegramUserId || '',
            title: functionCall.args?.title as string,
          };

          // Let createTodo() handle its own logic and return an ApiResponse
          const todoResponse = await this.createTodo(createUserApiDto);

          return todoResponse; // now caller gets something usable
        }
        case 'find-todo': {
          this.messages.push({
            role: 'model',
            parts: [{ functionCall }],
          });
  
          // Let createTodo() handle its own logic and return an ApiResponse
          const todoResponse = await this.findMyTodos(
            payload?.telegramUserId || '',
          );
  
          return todoResponse; 
        }
        case 'read-todo': {
          this.messages.push({
            role: 'model',
            parts: [{ functionCall }],
          });
  
          const functionPayload = {
            telegramUserId: payload?.telegramUserId,
            title: functionCall.args?.title,
          };
  
          // Let createTodo() handle its own logic and return an ApiResponse
          // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
          const todoResponse = await this.markAsRead(functionPayload as any);
  
          return todoResponse; // now caller gets something usable
        }
        default:
          break;
      }
    }
    // console.log(JSON.stringify(this.messages));
    return createApiResponse('Todo', HttpStatus.OK, true, response.text);
  }
}
