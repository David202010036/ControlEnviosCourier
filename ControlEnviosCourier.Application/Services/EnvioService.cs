using ControlEnviosCourier.Application.Contract;
using ControlEnviosCourier.Application.Dtos;
using ControlEnviosCourier.Domain.Entities;
using ControlEnviosCourier.Infrastructure.Repositories;
using System.ComponentModel.DataAnnotations;
using ControlEnviosCourier.Application.Models;

namespace ControlEnviosCourier.Application.Services
{

    public class EnvioService : IEnvioService
    {
        private readonly GenericRepository<Envio> repository;
        private readonly PaqueteRepository paquetes;
        private readonly ClienteRepository clientes;
        private readonly GenericRepository<EstadoEnvio> estados;

        public EnvioService(GenericRepository<Envio> repository,
            PaqueteRepository paquetes, GenericRepository<EstadoEnvio> estados, ClienteRepository clientes)
        {
            this.repository = repository;
            this.paquetes = paquetes;
            this.estados = estados;
            this.clientes = clientes;
        }

        public ServiceResult<List<EnvioDto>> ObtenerEnvios()
        {
            return ServiceResult<List<EnvioDto>>.SuccessResponse(repository.GetAll().Select(ConvertirDto).ToList());
        }

        public ServiceResult<EnvioDto> ObtenerEnvio(int id)
        {
            var envio = repository.GetById(id);
            if (envio == null) return ServiceResult<EnvioDto>.ErrorResponse("Envío no encontrado.", 404);
            return ServiceResult<EnvioDto>.SuccessResponse(ConvertirDto(envio));
        }

        public ServiceResult<EnvioDto> RegistrarEnvio(GuardarEnvioDto datos)
        {
            var error = Validar(datos);
            if (error != null)
                return ServiceResult<EnvioDto>.ErrorResponse(error);

            if (paquetes.GetById(datos.PaqueteId) == null)
                return ServiceResult<EnvioDto>.ErrorResponse("El paquete indicado no existe.");
            if (estados.GetById(datos.EstadoEnvioId) == null)
                return ServiceResult<EnvioDto>.ErrorResponse("El estado indicado no existe.");
            if (repository.Any(e => e.PaqueteId == datos.PaqueteId))
                return ServiceResult<EnvioDto>.ErrorResponse("El paquete ya tiene un envío registrado.", 409);
            if (estados.GetById(datos.EstadoEnvioId)!.Nombre.Trim().Equals("Entregado", StringComparison.OrdinalIgnoreCase) && !datos.FechaEntrega.HasValue)
                return ServiceResult<EnvioDto>.ErrorResponse("Indique la fecha de entrega para marcar el envío como entregado.");
            var envio = repository.Create(new Envio
            {
                CodigoSeguimiento = Guid.NewGuid().ToString("N"),
                PaqueteId = datos.PaqueteId,
                EstadoEnvioId = datos.EstadoEnvioId,
                Tarifa = datos.Tarifa,
                FechaEnvio = datos.FechaEnvio,
                FechaEntrega = datos.FechaEntrega
            });
            return ServiceResult<EnvioDto>.SuccessResponse(ConvertirDto(envio), 201, "Registro creado.");
        }

        public ServiceResult<EnvioDto> ActualizarEnvio(int id, GuardarEnvioDto datos)
        {
            var envio = repository.GetById(id);
            if (envio == null) return ServiceResult<EnvioDto>.ErrorResponse("Envío no encontrado.", 404);

            var error = Validar(datos);
            if (error != null)
                return ServiceResult<EnvioDto>.ErrorResponse(error);
            if (paquetes.GetById(datos.PaqueteId) == null)
                return ServiceResult<EnvioDto>.ErrorResponse("El paquete indicado no existe.");
            if (estados.GetById(datos.EstadoEnvioId) == null)
                return ServiceResult<EnvioDto>.ErrorResponse("El estado indicado no existe.");
            if (repository.Any(e => e.PaqueteId == datos.PaqueteId && e.Id != id))
                return ServiceResult<EnvioDto>.ErrorResponse("El paquete ya tiene un envío registrado.", 409);
            if (estados.GetById(datos.EstadoEnvioId)!.Nombre.Trim().Equals("Entregado", StringComparison.OrdinalIgnoreCase) && !datos.FechaEntrega.HasValue)
                return ServiceResult<EnvioDto>.ErrorResponse("Indique la fecha de entrega para marcar el envío como entregado.");
            envio.PaqueteId = datos.PaqueteId;
            envio.EstadoEnvioId = datos.EstadoEnvioId;
            envio.Tarifa = datos.Tarifa;
            envio.FechaEnvio = datos.FechaEnvio;
            envio.FechaEntrega = datos.FechaEntrega;
            repository.Update(envio);
            return ServiceResult<EnvioDto>.SuccessResponse(ConvertirDto(envio), message: "Registro actualizado.");
        }

        public ServiceResult<bool> EliminarEnvio(int id)
        {
            var envio = repository.GetById(id);
            if (envio == null) return ServiceResult<bool>.ErrorResponse("Envío no encontrado.", 404);
            repository.Delete(envio);
            return ServiceResult<bool>.SuccessResponse(true, message: "Registro eliminado.");
        }

        public ServiceResult<SeguimientoDto> ObtenerSeguimiento(string codigo)
        {
            var envio = repository.GetAll().FirstOrDefault(e => e.CodigoSeguimiento.Equals(codigo.Trim(), StringComparison.OrdinalIgnoreCase));
            if (envio == null) return ServiceResult<SeguimientoDto>.ErrorResponse("No se encontró un envío con ese código.", 404);
            var paquete = paquetes.GetById(envio.PaqueteId)!;
            var cliente = clientes.GetById(paquete.ClienteId)!;
            return ServiceResult<SeguimientoDto>.SuccessResponse(new SeguimientoDto
            {
                CodigoSeguimiento = envio.CodigoSeguimiento,
                Cliente = cliente.ObtenerReferencia(),
                Paquete = paquete.ObtenerReferencia(),
                Estado = estados.GetById(envio.EstadoEnvioId)!.Nombre,
                FechaEnvio = DateTime.SpecifyKind(envio.FechaEnvio, DateTimeKind.Unspecified),
                FechaEntrega = envio.FechaEntrega.HasValue ? DateTime.SpecifyKind(envio.FechaEntrega.Value, DateTimeKind.Unspecified) : null
            });
        }

        public ServiceResult<decimal> Cotizar(decimal peso, decimal? recargo)
        {
            if (peso < 0.01m || peso > 100000m || (recargo.HasValue && (recargo < 0 || recargo > 1000000m)))
                return ServiceResult<decimal>.ErrorResponse("El peso o recargo está fuera del rango permitido.");
            var tarifa = new TarifaPorPeso(100m, 75m);
            var total = recargo.HasValue ? tarifa.Calcular(peso, recargo.Value) : tarifa.Calcular(peso);
            return ServiceResult<decimal>.SuccessResponse(total);
        }

        private static EnvioDto ConvertirDto(Envio envio)
        {
            return new EnvioDto
            {
                Id = envio.Id, Referencia = envio.ObtenerReferencia(),
                CodigoSeguimiento = envio.CodigoSeguimiento,
                PaqueteId = envio.PaqueteId,
                EstadoEnvioId = envio.EstadoEnvioId,
                Tarifa = envio.Tarifa,
                FechaEnvio = DateTime.SpecifyKind(envio.FechaEnvio, DateTimeKind.Unspecified),
                FechaEntrega = envio.FechaEntrega.HasValue
                    ? DateTime.SpecifyKind(envio.FechaEntrega.Value, DateTimeKind.Unspecified)
                    : null
            };
        }
        private static string? Validar(GuardarEnvioDto datos)
        {
            if (datos == null) return "Debe indicar los datos del registro.";
            var errores = new List<ValidationResult>();
            if (Validator.TryValidateObject(datos, new ValidationContext(datos), errores, true))
                return null;
            return string.Join(" ", errores.Select(e => e.ErrorMessage));
        }
    }
}
