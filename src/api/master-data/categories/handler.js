class CategoriesHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;
    this.postCategoryHandler = this.postCategoryHandler.bind(this);
    this.getCategoriesHandler = this.getCategoriesHandler.bind(this);
    this.getCategoryByIdHandler = this.getCategoryByIdHandler.bind(this);
    this.putCategoryByIdHandler = this.putCategoryByIdHandler.bind(this);
  }
  async postCategoryHandler(request, h) {
    await this._validator.validatePostCategoryPayload(request.payload);
    const { category_name, created_by } = request.payload;
    const category_id = await this._service.addCategory({
      category_name,
      created_by,
    });
    const response = h.response({
      status: "success",
      message: "Kategori berhasil ditambahkan",
      data: {
        category_id,
        category_name,
      },
    });
    response.code(201);
    return response;
  }
  async getCategoriesHandler(request) {
    const { q } = request.query;
    const categories = await this._service.getCategories(q);
    return {
      status: "success",
      data: {
        categories,
      },
    };
  }
  async getCategoryByIdHandler(request) {
    const { category_id } = request.params;
    const category = await this._service.getCategoryById(category_id);
    return {
      status: "success",
      data: {
        category,
      },
    };
  }
  async putCategoryByIdHandler(request) {
    await this._validator.validatePutCategoryPayload(request.payload);
    const { category_id } = request.params;
    const { category_name, changed_by } = request.payload;
    const category = await this._service.editCategoryById(category_id, {
      category_name,
      changed_by,
    });
    return {
      status: "success",
      message: "Kategori berhasil diperbarui",
      data: {
        category,
      },
    };
  }
}

module.exports = CategoriesHandler;
