import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import {
  type CreateCategoryInput,
  type UpdateCategoryInput,
  slugifyCategoryName,
} from "./schemas";

const categoryInclude = {
  _count: {
    select: {
      cards: true,
    },
  },
} satisfies Prisma.CategoryInclude;

export type CategoryWithCount = Prisma.CategoryGetPayload<{
  include: typeof categoryInclude;
}>;

export async function listCategories(): Promise<CategoryWithCount[]> {
  return db.category.findMany({
    include: categoryInclude,
    orderBy: [{ createdAt: "asc" }, { name: "asc" }],
  });
}

export async function getCategoryById(id: string): Promise<CategoryWithCount> {
  const category = await db.category.findUnique({
    where: { id },
    include: categoryInclude,
  });

  if (!category) {
    throw new NotFoundError("Categoria não encontrada");
  }

  return category;
}

export async function createCategory(
  input: CreateCategoryInput,
): Promise<CategoryWithCount> {
  const slug = input.slug ?? slugifyCategoryName(input.name);

  if (!slug) {
    throw new ValidationError(
      "Não foi possível gerar um slug válido a partir do nome informado",
    );
  }

  try {
    return await db.category.create({
      data: {
        name: input.name,
        slug,
        color: input.color,
      },
      include: categoryInclude,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ConflictError("Já existe uma categoria com esse nome ou slug");
    }
    throw error;
  }
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
): Promise<CategoryWithCount> {
  const existing = await db.category.findUnique({ where: { id } });

  if (!existing) {
    throw new NotFoundError("Categoria não encontrada");
  }

  try {
    return await db.category.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.color !== undefined ? { color: input.color } : {}),
      },
      include: categoryInclude,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ConflictError("Já existe uma categoria com esse nome ou slug");
    }
    throw error;
  }
}

export async function deleteCategory(id: string): Promise<void> {
  const existing = await db.category.findUnique({ where: { id } });

  if (!existing) {
    throw new NotFoundError("Categoria não encontrada");
  }

  await db.category.delete({ where: { id } });
}
