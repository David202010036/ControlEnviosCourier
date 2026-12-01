using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ControlEnviosCourier.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class EnvioUnicoPorPaquete : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Envios_PaqueteId",
                table: "Envios");

            migrationBuilder.CreateIndex(
                name: "IX_Envios_PaqueteId",
                table: "Envios",
                column: "PaqueteId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Envios_PaqueteId",
                table: "Envios");

            migrationBuilder.CreateIndex(
                name: "IX_Envios_PaqueteId",
                table: "Envios",
                column: "PaqueteId");
        }
    }
}
