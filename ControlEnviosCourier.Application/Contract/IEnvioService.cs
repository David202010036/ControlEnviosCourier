using ControlEnviosCourier.Application.Dtos;
using ControlEnviosCourier.Application.Models;

namespace ControlEnviosCourier.Application.Contract;

public interface IEnvioService
{
    ServiceResult<List<EnvioDto>> ObtenerEnvios();
    ServiceResult<EnvioDto> ObtenerEnvio(int id);
    ServiceResult<EnvioDto> RegistrarEnvio(GuardarEnvioDto datos);
    ServiceResult<EnvioDto> ActualizarEnvio(int id, GuardarEnvioDto datos);
    ServiceResult<bool> EliminarEnvio(int id);
    ServiceResult<SeguimientoDto> ObtenerSeguimiento(string codigo);
    ServiceResult<decimal> Cotizar(decimal peso, decimal? recargo);
}
