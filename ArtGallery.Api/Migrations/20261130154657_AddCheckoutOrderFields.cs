using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ArtGallery.Api.Migrations;

/// <inheritdoc />
public partial class _20261130154657_AddCheckoutOrderFields : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<DateTimeOffset>(
            name: "CreatedAt",
            table: "Orders",
            type: "timestamp with time zone",
            nullable: false,
            defaultValueSql: "CURRENT_TIMESTAMP");

        migrationBuilder.AddColumn<string>(
            name: "PaymentMethod",
            table: "Orders",
            type: "character varying(20)",
            maxLength: 20,
            nullable: false,
            defaultValue: "BankTransfer");

        migrationBuilder.AddColumn<decimal>(
            name: "ShippingFee",
            table: "Orders",
            type: "numeric(12,2)",
            precision: 12,
            scale: 2,
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AddColumn<string>(
            name: "PaintingTitleAtPurchase",
            table: "OrderItems",
            type: "character varying(200)",
            maxLength: 200,
            nullable: false,
            defaultValue: "Artwork");

        migrationBuilder.Sql(
            """
            UPDATE "OrderItems" AS item
            SET "PaintingTitleAtPurchase" = painting."Title"
            FROM "Paintings" AS painting
            WHERE item."PaintingId" = painting."Id";
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "CreatedAt",
            table: "Orders");

        migrationBuilder.DropColumn(
            name: "PaymentMethod",
            table: "Orders");

        migrationBuilder.DropColumn(
            name: "ShippingFee",
            table: "Orders");

        migrationBuilder.DropColumn(
            name: "PaintingTitleAtPurchase",
            table: "OrderItems");
    }
}
