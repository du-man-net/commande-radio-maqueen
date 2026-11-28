// Proxy radio de l'API Maqueen_V5. Le robot doit utiliser le même groupe radio (23).
    // Les capteurs sont diffusés en continu et mis en cache à la réception.
namespace Maqueen_V5 {
    export enum Patrolling {
        //% block="activé"
        ON = 1,
        //% block="désactivé"
        OFF = 2
    }
    export enum PatrolSpeed {
        //% block="1"
        speed1 = 1,
        //% block="2"
        speed2 = 2,
        //% block="3"
        speed3 = 3
    }
    export enum Motors {
        //% block="gauche"
        M1 = 0,
        //% block="droite"
        M2 = 1,
        //% block="les deux"
        All = 2
    }
    export enum Servos {
        //% block="S1"
        S1 = 0,
        //% block="S2"
        S2 = 1
    }
    export enum Patrol {
        //% block="gauche (L)"
        L = 1,
        //% block="centre (M)"
        M = 2,
        //% block="droite (R)"
        R = 3
    }
    export enum SpeedGrade {
        //% block="1"
        speed1 = 1,
        //% block="2"
        speed2 = 2,
        //% block="3"
        speed3 = 3,
        //% block="4"
        speed4 = 4,
        //% block="5"
        speed5 = 5
    }
    export enum Dir {
        //% block="en avant"
        CW = 0,
        //% block="en arrière"
        CCW = 1
    }
    export enum Voltage {
        //% block="bas"
        Low = 0,
        //% block="haut"
        High = 1
    }
    export enum DirectionType {
        //% block="gauche"
        Left = 0,
        //% block="droite"
        Right = 1,
        //% block="les deux"
        All = 2
    }
    export enum DirectionType2 {
        //% block="gauche"
        Left = 0,
        //% block="droite"
        Right = 1
    }
    export enum BatteryType {
        //% block="alcaline"
        Alkaline = 1,
        //% block="lithium"
        Lithium = 0
    }
    export enum CarLightColors {
        //% block="rouge"
        Red = 1,
        //% block="vert"
        Green = 2,
        //% block="jaune"
        Yellow = 3,
        //% block="bleu"
        Blue = 4,
        //% block="violet"
        Purple = 5,
        //% block="cyan"
        Cyan = 6,
        //% block="blanc"
        White = 7,
        //% block="éteint"
        Black = 8
    }
    export enum MoveAction {
        //% block="avancer"
        Forward = 0,
        //% block="reculer"
        Backward = 1,
        //% block="tourner à droite"
        TurnRight = 2,
        //% block="tourner à gauche"
        TurnLeft = 3,
        //% block="s'arrêter"
        Stop = 4
    }
    export enum UltrasonicComparison {
        //% block="inférieure à"
        LessThan = 1,
        //% block="supérieure à"
        GreaterThan = 2,
        //% block="égale à"
        Equal = 3
    }

    let line = 0, adcL = 0, adcM = 0, adcR = 0, lightL = 0, lightR = 0, ultra = 500, battery = 0
    let version = ""
    let lastComparison = -1, lastThreshold = -1, lastStopMode = false, ultrasonicCondition = false
    let configAcknowledged = true, configSentAt = 0
    radio.setGroup(23)
    radio.onReceivedString(function (s: string) {
        let p = s.indexOf(":"); if (p < 1) return
        let k = s.substr(0, p), v = s.substr(p + 1)
        if (k == "L" || k == "R") line = parseInt(v)
        else if (k == "A0") adcL = parseInt(v)
        else if (k == "A1") adcM = parseInt(v)
        else if (k == "A2") adcR = parseInt(v)
        else if (k == "QL") lightL = parseInt(v)
        else if (k == "QR") lightR = parseInt(v)
        else if (k == "U") ultra = parseInt(v)
        else if (k == "UC") ultrasonicCondition = parseInt(v) == 1
        else if (k == "UA" && v == lastComparison + "," + lastThreshold + "," + (lastStopMode ? 1 : 0)) configAcknowledged = true
        else if (k == "B") battery = parseInt(v)
        else if (k == "V") version += v
    })
    // Les actions composées envoient un seul ordre ; le robot les exécute localement.
    function send(order: string, value: number) { radio.sendString(order + ":" + Math.round(value)) }
    function request(order: string) { radio.sendString(order + ":0") }
    function configureUltrasonic(operator: number, value: number, stopMode: boolean) {
        if (lastComparison != operator || lastThreshold != value || lastStopMode != stopMode) {
            lastComparison = operator
            lastThreshold = value
            lastStopMode = stopMode
            configAcknowledged = false
            configSentAt = 0
        }
        if (!configAcknowledged && (configSentAt == 0 || input.runningTime() - configSentAt >= 300)) {
            radio.sendString("US:" + operator + "," + value + "," + (stopMode ? 1 : 0))
            configSentAt = input.runningTime()
        }
    }
    // Réessaie une configuration si la trame radio ou son accusé de réception est perdu.
    basic.forever(function () {
        if (!configAcknowledged && lastComparison >= 0)
            configureUltrasonic(lastComparison, lastThreshold, lastStopMode)
        basic.pause(50)
    })

    // API Maqueen V5
    //% blockId=radio_v5_init block="initialiser le Maqueen V5 par radio" weight=255 group="Maqueen V5 (radio)"
    export function I2CInit(): void { /* Le micro:bit robot initialise le contrôleur au démarrage. */ }
    //% blockId=radio_v5_patrolling block="suivi de ligne|%patrol" weight=253 group="Maqueen V5 (radio)"
    export function patrolling(patrol: Patrolling) { send("PAT", patrol == Patrolling.ON ? 1 : 0) }
    //% blockId=radio_v5_patrol_speed block="régler la vitesse du suivi de ligne|%speed" weight=254 group="Maqueen V5 (radio)"
    export function patrolSpeed(speed: PatrolSpeed) { send("PS", speed) }
    //% blockId=radio_v5_motor block="moteur|%index|avancer|%direction|à la vitesse|%speed" speed.min=0 speed.max=255 weight=252 group="Maqueen V5 (radio)"
    export function motorRun(index: Motors, direction: Dir, speed: number) {
        speed = Math.constrain(speed, 0, 255)
        switch (index) {
            case Motors.All:
                radio.sendString("MA:" + direction + "," + speed)
                break
            case Motors.M1:
                radio.sendString("M0:" + direction + "," + speed)
                break
            case Motors.M2:
                radio.sendString("M1:" + direction + "," + speed)
                break
        }
    }
    //% blockId=radio_v5_move block="déplacer le Maqueen|%action|à la vitesse|%speed" speed.min=0 speed.max=255 weight=251 group="Maqueen V5 (radio)"
    export function move(action: MoveAction, speed: number = 120) {
        speed = Math.constrain(speed, 0, 255)
        radio.sendString("MV:" + action + "," + speed + ",0")
    }
    //% blockId=radio_v5_move_for block="déplacer le Maqueen|%action|à la vitesse|%speed|pendant|%seconds|secondes" speed.min=0 speed.max=255 seconds.min=0.1 seconds.max=60 weight=250 group="Maqueen V5 (radio)"
    export function moveFor(action: MoveAction, speed: number, seconds: number) {
        speed = Math.constrain(speed, 0, 255)
        let duration = Math.constrain(Math.round(seconds * 1000), 100, 60000)
        radio.sendString("MV:" + action + "," + speed + "," + duration)
    }
    //% blockId=radio_v5_ultrasonic_compare block="distance ultrason|%operator|%value|cm" value.min=0 value.max=500 weight=94 group="Maqueen V5 (radio)"
    export function ultrasonicCompare(operator: UltrasonicComparison, value: number): boolean {
        value = Math.constrain(value, 0, 500)
        configureUltrasonic(operator, value, false)
        return ultrasonicCondition
    }
    //% blockId=radio_v5_stop_on_distance block="arrêter le Maqueen si la distance ultrason|%operator|%value|cm" value.min=0 value.max=500 weight=93 group="Maqueen V5 (radio)"
    export function stopWhenUltrasonic(operator: UltrasonicComparison, value: number) {
        value = Math.constrain(value, 0, 500)
        configureUltrasonic(operator, value, true)
    }
    //% blockId=radio_v5_motor_stop block="arrêter le moteur|%motors" weight=240 group="Maqueen V5 (radio)"
    export function motorStop(motors: Motors) { motorRun(motors, Dir.CW, 0) }
    //% blockId=radio_v5_ultrasonic block="distance mesurée par le capteur ultrason" weight=95 group="Maqueen V5 (radio)"
    export function Ultrasonic(): number { return ultra }
    //% blockId=radio_v5_read_patrol block="état du capteur de ligne|%patrol" weight=20 group="Maqueen V5 (radio)"
    export function readPatrol(patrol: Patrol): number { return (line >> (3 - patrol)) & 1 }
    //% blockId=radio_v5_read_patrol_adc block="valeur ADC du capteur de ligne|%patrol" weight=21 group="Maqueen V5 (radio)"
    export function readPatrolData(patrol: Patrol): number {
        return patrol == Patrol.L ? adcL : patrol == Patrol.M ? adcM : adcR
    }
    //% blockId=radio_v5_servo block="servo|%index|angle|%angle" angle.min=0 angle.max=180 weight=90 group="Maqueen V5 (radio)"
    export function servoRun(index: Servos, angle: number) { send(index == Servos.S1 ? "S1" : "S2", Math.constrain(angle, 0, 180)) }
    //% block="feux RGB|%type|couleur|%rgb" weight=11 group="Maqueen V5 (radio)"
    export function setRgblLed(type: DirectionType, rgb: CarLightColors) { if (type != DirectionType.Right) send("CL", rgb); if (type != DirectionType.Left) send("CR", rgb) }
    //% block="feux RGB|%type|nombre de clignotements|%number|vitesse|%grade|couleur|%rgb" inlineInputMode=inline num.min=0 num.max=255 weight=11 group="Maqueen V5 (radio)"
    export function setRgbBlink(type: DirectionType, number: number, grade: SpeedGrade, rgb: CarLightColors) {
        if (type != DirectionType.Right) { send("CL", rgb); send("GL", grade); send("BL", number) }
        if (type != DirectionType.Left) { send("CR", rgb); send("GR", grade); send("BR", number) }
    }
    //% block="feux RGB|%type|vitesse du fondu|%grade" weight=11 group="Maqueen V5 (radio)"
    export function setRgbchange(type: DirectionType, grade: SpeedGrade) { if (type != DirectionType.Right) send("FL", grade); if (type != DirectionType.Left) send("FR", grade) }
    //% block="éteindre les feux RGB|%type" weight=11 group="Maqueen V5 (radio)"
    export function setRgbOff(type: DirectionType) { setRgblLed(type, CarLightColors.Black) }
    //% block="luminosité mesurée à gauche ou à droite|%type" weight=16 group="Maqueen V5 (radio)"
    export function readLightIntensity(type: DirectionType2): number { return type == DirectionType2.Left ? lightL : lightR }
    //% block="niveau de batterie|%type" weight=16 group="Maqueen V5 (radio)"
    export function getBatteryData(type: BatteryType = BatteryType.Alkaline): number { send("BT", type); return battery }
    //% blockId=radio_v5_version block="version du Maqueen V5" weight=1 group="Maqueen V5 (radio)"
    export function readVersion(): string { version = ""; request("V?"); return version }
}
