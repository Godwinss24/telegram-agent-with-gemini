import { Controller,} from '@nestjs/common';
import { TodoService } from './todo.service';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { MessagePattern } from '@nestjs/microservices';

@Controller('todo')
export class TodoController {
  constructor(private readonly todoService: TodoService) {}

  @MessagePattern({ cmd: "create_todo" })
  create(createTodoDto: CreateTodoDto) {
    return this.todoService.handleCreation(createTodoDto);
  }

  @MessagePattern({ cmd: "find_all_my_todos" })
  findAll(userId: string) {
    return this.todoService.findAllMyTodos(userId);
  }

  @MessagePattern({ cmd: "find_one_todo" })
  findOne(id: string) {
    return this.todoService.getTodoById(id);
  }

  @MessagePattern({ cmd: "mark_todo_as_read" })
  update_to_read(id: string) {
    return this.todoService.markTodoAsRead(id);
  }

  @MessagePattern({ cmd: "mark_todo_as_read_using_title" })
  update_to_read_with_title(payload: {userId: string, title: string}) {
    return this.todoService.markTodoAsReadUsingTitle(payload.userId,payload.title );
  }

  @MessagePattern({ cmd: "update_todo" })
  update(payload: {id: string, updateTodoDto: UpdateTodoDto}) {
    return this.todoService.update(payload.id, payload.updateTodoDto);
  }




}
