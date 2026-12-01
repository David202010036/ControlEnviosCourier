namespace ControlEnviosCourier.Domain.Core;

public abstract class CalculadoraTarifa
{
    public abstract decimal Calcular(decimal peso);

    public decimal Calcular(decimal peso, decimal recargo)
    {
        if (recargo < 0) throw new ArgumentOutOfRangeException(nameof(recargo));
        return decimal.Round(Calcular(peso) + recargo, 2, MidpointRounding.AwayFromZero);
    }
}
