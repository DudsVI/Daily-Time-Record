import { prisma } from "../lib/prisma.js";
import type {
  StudentCreateInput,
  StudentUpdateInput,
} from "../schemas/student.schema.js";
import { AppError } from "../utils/app-error.js";

export const studentService = {
  create(input: StudentCreateInput) {
    return prisma.student.create({
      data: input,
    });
  },

  findMany() {
    return prisma.student.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });
  },

  async findById(id: string) {
    const student = await prisma.student.findUnique({
      where: { id },
    });

    if (!student) {
      throw new AppError(404, "Student not found");
    }

    return student;
  },

  update(id: string, input: StudentUpdateInput) {
    return prisma.student.update({
      where: { id },
      data: input,
    });
  },

  delete(id: string) {
    return prisma.student.delete({
      where: { id },
    });
  },
};
