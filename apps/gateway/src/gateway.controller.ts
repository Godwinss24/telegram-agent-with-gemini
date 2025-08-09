/* eslint-disable @typescript-eslint/no-unsafe-return */
import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { GatewayService } from './gateway.service';
import { CreateTodoDto } from 'apps/workflow/src/todo/dto/create-todo.dto';

@Controller('gateway')
export class GatewayController {
  constructor(private readonly gatewayService: GatewayService) {}

  @Get()
  getHello(): string {
    return this.gatewayService.getHello();
  }

  @HttpCode(HttpStatus.CREATED)
  @Post("create")
  create(@Body() createUserApiDto: CreateTodoDto) {
    return this.gatewayService.createTodo(createUserApiDto);
  }

  @Post("create_gemini")
  create_gemini(@Body() payload: {message: string, telegramUserId: string}) {
    return this.gatewayService.promptGemini(payload);
  }


}
