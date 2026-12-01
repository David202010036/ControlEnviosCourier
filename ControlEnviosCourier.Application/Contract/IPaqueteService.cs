using ControlEnviosCourier.Application.Dtos;
using ControlEnviosCourier.Application.Models;

namespace ControlEnviosCourier.Application.Contract;

public interface IPaqueteService
{
    ServiceResult<List<PaqueteDto>> ObtenerPaquetes();
    ServiceResult<PaqueteDto> ObtenerPaquete(int id);
    ServiceResult<PaqueteDto> RegistrarPaquete(GuardarPaqueteDto datos);
    ServiceResult<PaqueteDto> ActualizarPaquete(int id, GuardarPaqueteDto datos);
    ServiceResult<bool> EliminarPaquete(int id);
}
