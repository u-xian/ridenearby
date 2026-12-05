"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Refunds", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      paymentId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Payments", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      amount: {
        allowNull: false,
        type: Sequelize.DECIMAL(10, 2),
      },
      reason: {
        type: Sequelize.STRING(255),
      },
      reference: {
        type: Sequelize.STRING(100),
      },
      status: {
        allowNull: false,
        type: Sequelize.STRING(10),
        defaultValue: "done",
      },
      createdBy: {
        type: Sequelize.INTEGER,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });

    await queryInterface.addIndex("Refunds", ["paymentId"]);
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("Refunds");
  },
};
