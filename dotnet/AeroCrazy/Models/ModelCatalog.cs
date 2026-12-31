namespace AeroCrazy.Models;

/// <summary>Número de cada modelo pedido pelo navegador.</summary>
public static class ModelCatalog
{
    public static MeshBuilder Build(int kind) => kind switch
    {
        0 => AircraftModel.Body(),
        1 => AircraftModel.Propeller(),
        3 => RaptorModel.Body(),
        4 => DroneModel.Build(),
        5 => DredgerModel.Build(),
        6 => SpireModel.Build(),
        7 => FuelRingModel.Build(),
        8 => ArchModel.Build(),
        9 => ShotModel.Build(),
        10 => PalmModel.Build(),
        11 => GateModel.Build(),
        12 => BeaconModel.Build(),
        13 => RoundTreeModel.Build(),
        14 => TowerModel.Build(),
        15 => ClassicCockpit.Build(),
        16 => JetCockpit.Build(),
        17 => MissileModel.Radar(),
        18 => MissileModel.Heat(),
        19 => BayDoorModel.Build(0.80f, 1.7f),
        20 => BayDoorModel.Build(0.42f, 1.35f),
        _ => TreeModel.Build(),
    };
}
