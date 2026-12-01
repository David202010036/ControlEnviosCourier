using ControlEnviosCourier.Application.Dtos;
using ControlEnviosCourier.Application.Models;

namespace ControlEnviosCourier.Application.Contract;

public interface IEstadoEnvioService
{
    ServiceResult<List<EstadoEnvioDto>> ObtenerEstados();
    ServiceResult<EstadoEnvioDto> ObtenerEstado(int id);
    ServiceResult<EstadoEnvioDto> RegistrarEstado(GuardarEstadoEnvioDto datos);
    ServiceResult<EstadoEnvioDto> ActualizarEstado(int id, GuardarEstadoEnvioDto datos);
    ServiceResult<bool> EliminarEstado(int id);
}
