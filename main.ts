// Proxy radio de l'API Maqueen_V5. Le robot doit utiliser le même groupe radio (23).
// Les capteurs sont mis en cache à la réception ; les fonctions de lecture demandent
// aussi une nouvelle mesure puis renvoient la dernière valeur reçue (non bloquant).
namespace Maqueen_V5 {
    export enum Patrolling { ON = 1, OFF = 2 }
    export enum PatrolSpeed { speed1 = 1, speed2 = 2, speed3 = 3 }
    export enum Motors { M1 = 0, M2 = 1, All = 2 }
    export enum Servos { S1 = 0, S2 = 1 }
    export enum Patrol { L = 1, M = 2, R = 3 }
    export enum SpeedGrade { speed1 = 1, speed2 = 2, speed3 = 3, speed4 = 4, speed5 = 5 }
    export enum Dir { CW = 0, CCW = 1 }
    export enum Voltage { Low = 0, High = 1 }
    export enum DirectionType { Left = 0, Right = 1, All = 2 }
    export enum DirectionType2 { Left = 0, Right = 1 }
    export enum BatteryType { Alkaline = 1, Lithium = 0 }
    export enum CarLightColors { Red=1, Green=2, Yellow=3, Blue=4, Purple=5, Cyan=6, White=7, Black=8 }

    let line = 0, adcL = 0, adcM = 0, adcR = 0, lightL = 0, lightR = 0, ultra = 500, battery = 0
    let version = ""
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
        else if (k == "B") battery = parseInt(v)
        else if (k == "V") version += v
    })
    function send(order: string, value: number) { radio.sendString(order + ":" + Math.round(value)) }
    function request(order: string) { radio.sendString(order + ":0") }

    // API Maqueen V5
    //% blockId=radio_v5_init block="initialize Maqueen V5 over radio" weight=255 group="Maqueen_v5"
    export function I2CInit(): void { /* Le micro:bit robot initialise le contrôleur au démarrage. */ }
    //% blockId=radio_v5_patrolling block="Line patrolling|%patrol" weight=253 group="Maqueen_v5"
    export function patrolling(patrol: Patrolling) { send("PAT", patrol == Patrolling.ON ? 1 : 0) }
    //% blockId=radio_v5_patrol_speed block="set the speed of Line patrol|%speed" weight=254 group="Maqueen_v5"
    export function patrolSpeed(speed: PatrolSpeed) { send("PS", speed) }
    //% blockId=radio_v5_motor block="motor|%index|move|%direction|at speed|%speed" speed.min=0 speed.max=255 weight=252 group="Maqueen_v5"
    export function motorRun(index: Motors, direction: Dir, speed: number) {
        speed = Math.constrain(speed, 0, 255)
        if (index == Motors.M1 || index == Motors.All) radio.sendString("M0:" + direction + "," + speed)
        if (index == Motors.M2 || index == Motors.All) radio.sendString("M1:" + direction + "," + speed)
    }
    //% blockId=radio_v5_motor_stop block="motor |%motors stop" weight=240 group="Maqueen_v5"
    export function motorStop(motors: Motors) { motorRun(motors, Dir.CW, 0) }
    //% blockId=radio_v5_ultrasonic block="read ultrasonic sensor" weight=95 group="Maqueen_v5"
    export function Ultrasonic(): number { request("U?"); return ultra }
    //% blockId=radio_v5_read_patrol block="read line sensor |%patrol state" weight=20 group="Maqueen_v5"
    export function readPatrol(patrol: Patrol): number { request("R?"); return (line >> (3 - patrol)) & 1 }
    //% blockId=radio_v5_read_patrol_adc block="read line sensor |%patrol ADC data" weight=21 group="Maqueen_v5"
    export function readPatrolData(patrol: Patrol): number {
        request(patrol == Patrol.L ? "A0?" : patrol == Patrol.M ? "A1?" : "A2?")
        return patrol == Patrol.L ? adcL : patrol == Patrol.M ? adcM : adcR
    }
    //% blockId=radio_v5_servo block="servo|%index|angle|%angle" angle.min=0 angle.max=180 weight=90 group="Maqueen_v5"
    export function servoRun(index: Servos, angle: number) { send(index == Servos.S1 ? "S1" : "S2", Math.constrain(angle, 0, 180)) }
    //% block="RGB Car Lights %type color %rgb" weight=11 group="Maqueen_v5"
    export function setRgblLed(type: DirectionType, rgb: CarLightColors) { if (type != DirectionType.Right) send("CL", rgb); if (type != DirectionType.Left) send("CR", rgb) }
    //% block="RGB Car Lights |%type Number of flashes |%number Level of flashes |%grade color |%rgb" inlineInputMode=inline num.min=0 num.max=255 weight=11 group="Maqueen_v5"
    export function setRgbBlink(type: DirectionType, number: number, grade: SpeedGrade, rgb: CarLightColors) {
        if (type != DirectionType.Right) { send("CL", rgb); send("GL", grade); send("BL", number) }
        if (type != DirectionType.Left) { send("CR", rgb); send("GR", grade); send("BR", number) }
    }
    //% block="RGB Car Lights |%type Level of change |%grade" weight=11 group="Maqueen_v5"
    export function setRgbchange(type: DirectionType, grade: SpeedGrade) { if (type != DirectionType.Right) send("FL", grade); if (type != DirectionType.Left) send("FR", grade) }
    //% block="Close |%type RGB Car Lights" weight=11 group="Maqueen_v5"
    export function setRgbOff(type: DirectionType) { setRgblLed(type, CarLightColors.Black) }
    //% block="Read Light Values %type" weight=16 group="Maqueen_v5"
    export function readLightIntensity(type: DirectionType2): number { request(type == DirectionType2.Left ? "QL?" : "QR?"); return type == DirectionType2.Left ? lightL : lightR }
    //% block="Read battery Values %type" weight=16 group="Maqueen_v5"
    export function getBatteryData(type: BatteryType = BatteryType.Alkaline): number { send("BT", type); request("B?"); return battery }
    //% blockId=radio_v5_version block="get product information" weight=1 group="Maqueen_v5"
    export function readVersion(): string { version = ""; request("V?"); return version }
}
