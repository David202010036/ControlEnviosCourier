# Ruta Clara

Proyecto final de Programación II. Sistema de control de envíos para courier.

**Estudiante:** David Isaac Vásquez Somon

Permite administrar clientes, paquetes, estados y envíos desde una interfaz web. Incluye cotización por peso y consulta por código de seguimiento.

## Estructura

- **Web:** interfaz en HTML, CSS y JavaScript.
- **API:** Controllers y configuración.
- **Application:** DTO, contratos y servicios.
- **Domain:** entidades y cálculo de tarifas.
- **Infrastructure:** contexto y repositorios.

La interfaz y la API se ejecutan por separado y se comunican mediante HTTP y JSON. La información se guarda en SQL Server.

## Ejecución

1. Abrir `ControlEnviosCourier.slnx` en Visual Studio con .NET 10 instalado.
2. En SSMS, ejecutar primero la línea `CREATE DATABASE` de `Database/CrearBaseDeDatos.sql` y después el resto del archivo. Ejecutar `Database/DatosIniciales.sql` para agregar los estados iniciales.
3. Revisar la conexión a SQL Server en `ControlEnviosCourier.API/appsettings.json`. La configuración utiliza `.\SQLEXPRESS` y la base `ControlEnviosCourierFinal`.
4. En las propiedades de la solución, seleccionar varios proyectos de inicio: **API** y **Web**, ambos con el perfil **http**.
5. Ejecutar la solución y abrir [la interfaz](http://localhost:5262). Swagger está en [la API](http://localhost:5162/swagger).

Si se cambian los puertos, actualizar `ControlEnviosCourier.Web/wwwroot/config.json` y los orígenes permitidos en `ControlEnviosCourier.API/appsettings.json`.

## Documentos

- [Requerimientos](Documentacion/Requerimientos.pdf)
- [Diseño y POO](Documentacion/Diseno.pdf)
- [Presentación](Documentacion/Presentacion.pdf)
- [Presentación en Canva](https://www.canva.com/d/tAmTx8RyfMnMLYE)
