using ControlEnviosCourier.Domain.Core;

namespace ControlEnviosCourier.Domain.Entities
{
    public class Cliente : BaseEntity
    {
        public Cliente() { }

        public Cliente(string nombre, string apellido)
        {
            Nombre = nombre;
            Apellido = apellido;
        }

        public override string ObtenerReferencia() => $"{Nombre} {Apellido}".Trim();

        public string Nombre { get; set; } = string.Empty;
        public string Apellido { get; set; } = string.Empty;
        public string Cedula { get; set; } = string.Empty;
        public string Telefono { get; set; } = string.Empty;
        public string Correo { get; set; } = string.Empty;
        public string Direccion { get; set; } = string.Empty;
    }
}
