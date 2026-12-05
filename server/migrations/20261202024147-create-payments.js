"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Payments", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      tripId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Trips", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      riderId: {
        type: Sequelize.INTEGER,
      },
      method: {
        allowNull: false,
        type: Sequelize.STRING(10),
      },
      provider: {
        allowNull: false,
        type: Sequelize.STRING,
      },
      amount: {
        allowNull: false,
        type: Sequelize.DECIMAL(10, 2),
      },
      currency: {
        allowNull: false,
        type: Sequelize.STRING(3),
      },
      status: {
        allowNull: false,
        type: Sequelize.STRING(10),
        defaultValue: "pending",
      },
      reference: {
        type: Sequelize.STRING(100),
      },
      phone: {
        type: Sequelize.STRING(20),
      },
      failureReason: {
        type: Sequelize.STRING(255),
      },
      paidAt: {
        type: Sequelize.DATE,
      },
      refundedAmount: {
        allowNull: false,
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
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

    await queryInterface.addIndex("Payments", ["tripId"], {
      unique: true,
      where: { status: ["pending", "paid"] },
      name: "payments_one_active_per_trip",
    });
    await queryInterface.addIndex("Payments", ["status"]);
    await queryInterface.addIndex("Payments", ["riderId"]);
    await queryInterface.addIndex("Payments", ["createdAt"]);
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("Payments");
  },
};
