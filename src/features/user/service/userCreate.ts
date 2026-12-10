import createUser from "../data/create";
import { CreateUserInput } from "../types/userSchema";

async function createUserService(data: CreateUserInput) {
  try {
    await createUser(data);
  } catch (error) {
    console.log(error);
  }
}

export default createUserService;
