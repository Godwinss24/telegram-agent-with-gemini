import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { CreateTodoDto } from './dto/create-todo.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { Todo } from './entities/todo.entity';
import { createApiResponse, } from '../shared/utilities/apiResponse';

@Injectable()
export class TodoService {
  constructor(@InjectRepository(Todo) private todoRepo: Repository<Todo> ){}

  create(createTodoDto: CreateTodoDto) {
    const newTodo = this.todoRepo.create(createTodoDto)
    return this.todoRepo.save(newTodo);
  }

  findAll(userId: string) {
    return this.todoRepo.find({
      where: {
        telegramUserId: userId,
        completed: false
      }
    })
  }

  findOne(id: string) {
    return this.todoRepo.findOne({
      where: {
        id:id
      }
    })
  }

  findOneByTitle(userId: string, title: string) {
    return this.todoRepo.findOne({
      where: {
        telegramUserId: userId,
        title: ILike(`%${title}%`)
      }
    });
  }
  

  update(id: string, updateTodoDto: any) {
    return this.todoRepo.update(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      {id}, {...updateTodoDto}
    )
  }

  async handleCreation(createTodoDto: CreateTodoDto) {
    try {
      await this.create(createTodoDto);
  
      return createApiResponse(
        "Todo created",
        HttpStatus.CREATED,
        true,
        null
      );
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
  
      throw new HttpException(
        createApiResponse(
          "Something went wrong",
          HttpStatus.INTERNAL_SERVER_ERROR,
          false,
          null
        ),
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
  

  async findTodo(id: string) {
    try {
      const todo = await this.findOne(id);
  
      if (!todo) {
        throw new HttpException(
          createApiResponse("Todo not found", HttpStatus.NOT_FOUND, false, null),
          HttpStatus.NOT_FOUND
        );
      }
  
      return createApiResponse(
        "Todo found",
        HttpStatus.OK,
        true,
        {
          title: todo.title,
          hasUserCompletedTodo: todo.completed
        }
      );
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
  
      throw new HttpException(
        createApiResponse("Something went wrong", HttpStatus.INTERNAL_SERVER_ERROR, false, null),
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
  
  async markTodoAsRead(id: string) {
    try {
      await this.update(id, { completed: true });
  
      return createApiResponse(
        "Todo marked as read",
        HttpStatus.OK,
        true,
        null
      );
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
  
      throw new HttpException(
        createApiResponse("Something went wrong", HttpStatus.INTERNAL_SERVER_ERROR, false, null),
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  async markTodoAsReadUsingTitle(userId: string, title: string){
    try {
      const todo = await this.findOneByTitle(userId, title);

      if(!todo){
        return createApiResponse(
          "Error! Todo with that title not found",
          HttpStatus.NOT_FOUND,
          false,
          null
        );
      }

      await this.update(todo.id, {completed: true});
      return createApiResponse(
        "Todo marked as completed",
        HttpStatus.OK,
        true,
        null
      );
    } catch (error:any) {
      return createApiResponse(
        "An error occurred while updating the todo",
        HttpStatus.INTERNAL_SERVER_ERROR,
        false,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        error.message
      );
    }
  }
  
  async findAllMyTodos(userId: string) {
    try {
      const todos = await this.findAll(userId);
  
      if (!todos || todos.length === 0) {
        throw new HttpException(
          createApiResponse("Todos not found", HttpStatus.NOT_FOUND, false, null),
          HttpStatus.NOT_FOUND
        );
      }
  
      return createApiResponse(
        "Todos found",
        HttpStatus.OK,
        true,
        todos
      );
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
  
      throw new HttpException(
        createApiResponse("Something went wrong", HttpStatus.INTERNAL_SERVER_ERROR, false, null),
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
  
  async getTodoById(todoId: string) {
    try {
      const todo = await this.findOne(todoId);
  
      if (!todo) {
        throw new HttpException(
          createApiResponse("Todo not found", HttpStatus.NOT_FOUND, false, null),
          HttpStatus.NOT_FOUND
        );
      }
  
      return createApiResponse(
        "Todo found",
        HttpStatus.OK,
        true,
        todo
      );
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
  
      throw new HttpException(
        createApiResponse("Something went wrong", HttpStatus.INTERNAL_SERVER_ERROR, false, null),
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
  
}
