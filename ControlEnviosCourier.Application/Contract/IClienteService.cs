using ControlEnviosCourier.Application.Dtos;
using ControlEnviosCourier.Application.Models;

namespace ControlEnviosCourier.Application.Contract;

public interface IClienteService
{
    ServiceResult<List<ClienteDto>> ObtenerClientes();
    ServiceResult<ClienteDto> ObtenerCliente(int id);
    ServiceResult<ClienteDto> RegistrarCliente(GuardarClienteDto datos);
    ServiceResult<ClienteDto> ActualizarCliente(int id, GuardarClienteDto datos);
    ServiceResult<bool> EliminarCliente(int id);
}
