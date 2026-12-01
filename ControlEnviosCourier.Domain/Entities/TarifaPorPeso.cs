using ControlEnviosCourier.Domain.Core;

namespace ControlEnviosCourier.Domain.Entities;

public class TarifaPorPeso : CalculadoraTarifa
{
    public decimal CargoBase { get; }
    public decimal PrecioPorKg { get; }

    public TarifaPorPeso(decimal cargoBase, decimal precioPorKg)
    {
        if (cargoBase < 0) throw new ArgumentOutOfRangeException(nameof(cargoBase));
        if (precioPorKg < 0) throw new ArgumentOutOfRangeException(nameof(precioPorKg));
        CargoBase = cargoBase;
        PrecioPorKg = precioPorKg;
    }

    public override decimal Calcular(decimal peso)
    {
        if (peso <= 0) throw new ArgumentOutOfRangeException(nameof(peso));
        return decimal.Round(CargoBase + peso * PrecioPorKg, 2, MidpointRounding.AwayFromZero);
    }
}
