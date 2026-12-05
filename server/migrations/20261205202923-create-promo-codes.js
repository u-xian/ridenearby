"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("PromoCodes", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      code: {
        allowNull: false,
        type: Sequelize.STRING(20),
      },
      description: {
        type: Sequelize.STRING(255),
      },
      type: {
        allowNull: false,
        type: Sequelize.STRING(10),
      },
      value: {
        allowNull: false,
        type: Sequelize.DECIMAL(10, 2),
      },
      maxDiscount: {
        type: Sequelize.DECIMAL(10, 2),
      },
      minFare: {
        allowNull: false,
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0,
      },
      startsAt: {
        type: Sequelize.DATE,
      },
      expiresAt: {
        type: Sequelize.DATE,
      },
      maxUses: {
        type: Sequelize.INTEGER,
      },
      maxUsesPerRider: {
        allowNull: false,
        type: Sequelize.INTEGER,
        defaultValue: 1,
      },
      usedCount: {
        allowNull: false,
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      isActive: {
        allowNull: false,
        type: Sequelize.BOOLEAN,
        defaultValue: true,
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

    await queryInterface.addIndex("PromoCodes", ["code"], {
      unique: true,
      name: "promo_codes_code_unique",
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("PromoCodes");
  },
};
