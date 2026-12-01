namespace ControlEnviosCourier.Application.Dtos;

public class SeguimientoDto
{
    public string CodigoSeguimiento { get; set; } = string.Empty;
    public string Cliente { get; set; } = string.Empty;
    public string Paquete { get; set; } = string.Empty;
    public string Estado { get; set; } = string.Empty;
    public DateTime FechaEnvio { get; set; }
    public DateTime? FechaEntrega { get; set; }
}
