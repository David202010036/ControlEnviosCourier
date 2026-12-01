using ControlEnviosCourier.Application.Contract;
using ControlEnviosCourier.Application.Models;
using ControlEnviosCourier.Application.Services;
using Microsoft.AspNetCore.Mvc;
using ControlEnviosCourier.Domain.Entities;
using ControlEnviosCourier.Infrastructure.Context;
using ControlEnviosCourier.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers().ConfigureApiBehaviorOptions(options =>
{
    options.InvalidModelStateResponseFactory = actionContext =>
    {
        var errores = actionContext.ModelState.Values
            .SelectMany(v => v.Errors)
            .Select(e => string.IsNullOrWhiteSpace(e.ErrorMessage) ? "Datos inválidos." : e.ErrorMessage);
        return new BadRequestObjectResult(ServiceResult<object>.ErrorResponse(string.Join(" ", errores)));
    };
});
builder.Services.AddSwaggerGen();
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));
builder.Services.AddScoped<ClienteRepository>();
builder.Services.AddScoped<PaqueteRepository>();
builder.Services.AddScoped<GenericRepository<Envio>>();
builder.Services.AddScoped<GenericRepository<EstadoEnvio>>();

builder.Services.AddScoped<IClienteService, ClienteService>();
builder.Services.AddScoped<IPaqueteService, PaqueteService>();
builder.Services.AddScoped<IEstadoEnvioService, EstadoEnvioService>();
builder.Services.AddScoped<IEnvioService, EnvioService>();

builder.Services.AddCors(options => options.AddPolicy("Frontend", policy =>
    policy.WithOrigins(builder.Configuration.GetSection("FrontendOrigins").Get<string[]>() ?? Array.Empty<string>())
        .AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();
app.Use(async (context, next) =>
{
    try { await next(); }
    catch (DbUpdateException ex)
    {
        app.Logger.LogWarning(ex, "No se pudo guardar el registro.");
        context.Response.StatusCode = 409;
        await context.Response.WriteAsJsonAsync(ServiceResult<object>.ErrorResponse(
            "El registro está relacionado con otros datos o contiene un valor duplicado.", 409));
    }
});
app.UseCors("Frontend");

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseAuthorization();
app.MapControllers();
app.Run();
