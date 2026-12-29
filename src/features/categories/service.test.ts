import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { resetTestDatabase } from "@/test/db-helper";
import {
  createCategorySchema,
  slugifyCategoryName,
  updateCategorySchema,
} from "./schemas";
import {
  createCategory,
  deleteCategory,
  getCategoryById,
  listCategories,
  updateCategory,
} from "./service";

describe("categories domain", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  describe("Zod schemas & helpers", () => {
    it("gera slug limpo para nomes com acentos e barra", () => {
      expect(slugifyCategoryName("Conteúdo/Vídeo")).toBe("conteudo-video");
      expect(slugifyCategoryName("Negócio & Vendas")).toBe("negocio-vendas");
    });

    it("rejeita nome vazio e cor inválida", () => {
      const emptyName = createCategorySchema.safeParse({
        name: "   ",
        color: "#3B82F6",
      });
      expect(emptyName.success).toBe(false);

      const badColor = createCategorySchema.safeParse({
        name: "Estudos",
        color: "azul",
      });
      expect(badColor.success).toBe(false);
    });

    it("rejeita atualização sem nenhum campo", () => {
      const emptyUpdate = updateCategorySchema.safeParse({});
      expect(emptyUpdate.success).toBe(false);
    });
  });

  describe("service CRUD", () => {
    it("cria, lista, busca, atualiza e remove categorias", async () => {
      const parsed = createCategorySchema.parse({
        name: "Conteúdo/Vídeo",
        color: "#8B5CF6",
      });

      const created = await createCategory(parsed);
      expect(created.name).toBe("Conteúdo/Vídeo");
      expect(created.slug).toBe("conteudo-video");
      expect(created.color).toBe("#8B5CF6");
      expect(created._count.cards).toBe(0);

      const fetched = await getCategoryById(created.id);
      expect(fetched.id).toBe(created.id);

      const updated = await updateCategory(
        created.id,
        updateCategorySchema.parse({ name: "Vídeos", color: "#06B6D4" }),
      );
      expect(updated.name).toBe("Vídeos");
      expect(updated.color).toBe("#06B6D4");

      const all = await listCategories();
      expect(all).toHaveLength(1);

      await deleteCategory(created.id);
      expect(await listCategories()).toHaveLength(0);
    });

    it("lança ConflictError ao tentar criar categoria com nome ou slug duplicado", async () => {
      await createCategory(
        createCategorySchema.parse({ name: "Estudos", color: "#3B82F6" }),
      );

      await expect(
        createCategory(
          createCategorySchema.parse({ name: "Estudos", color: "#10B981" }),
        ),
      ).rejects.toBeInstanceOf(ConflictError);

      await expect(
        createCategory(
          createCategorySchema.parse({
            name: "Outro Nome",
            slug: "estudos",
            color: "#10B981",
          }),
        ),
      ).rejects.toBeInstanceOf(ConflictError);
    });

    it("lança NotFoundError para IDs inexistentes", async () => {
      await expect(getCategoryById("id-inexistente")).rejects.toBeInstanceOf(
        NotFoundError,
      );
      await expect(
        updateCategory(
          "id-inexistente",
          updateCategorySchema.parse({ color: "#000000" }),
        ),
      ).rejects.toBeInstanceOf(NotFoundError);
      await expect(deleteCategory("id-inexistente")).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });

    it("lança ValidationError quando o nome não gera um slug válido", async () => {
      await expect(
        createCategory(
          createCategorySchema.parse({ name: "!!!", color: "#3B82F6" }),
        ),
      ).rejects.toBeInstanceOf(ValidationError);
    });

    it("ao remover uma categoria ligada a um cartão, mantém o cartão com categoryId null", async () => {
      const category = await createCategory(
        createCategorySchema.parse({ name: "Pessoal", color: "#F59E0B" }),
      );
      const card = await db.card.create({
        data: {
          title: "Card ligado à categoria",
          categoryId: category.id,
        },
      });

      await deleteCategory(category.id);

      const refreshedCard = await db.card.findUnique({
        where: { id: card.id },
      });
      expect(refreshedCard).not.toBeNull();
      expect(refreshedCard?.categoryId).toBeNull();
    });
  });
});
