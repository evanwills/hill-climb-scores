# Hill Climb Racing scores

## Purpose

An PWA to record and view statistical information vehicle/stage high scores on Hill Climb Racing (original)

## Essential requirements

1. Offline first SPA
2. Meets WCAG 2.2 AA compliance standards
3. Built on Vite, Lit Element & TypeScript
4. Uses IndexedDB for local storage
5. Minimal external dependencies
6. Uses [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance)
7. Light/Dark mode (defaults to system/browser preferred mode)

## General requirements

* Track distances for each vehicle on each stage in Hill Climb Racing (original)
* View statistics for each vehicle across all stages including:
  * Total distance travelled for vehicle
  * Maximum Longest distance for vehicle
  * Minimum Longest distance for vehicle
  * Average Longest distance for vehicle
* View statistics for all vehicles across each stage including:
  * Total distance travelled for stage
  * Maximum Longest distance for stage
  * Minimum Longest distance for stage
  * Average Longest distance for stage
* View global statistics
* Make it easy to target which vehicle/stage combination is likely to have room for improvement.
* Ability to add new vehicles & stages


## Vehicle data

* Vehicle ID
* Vehicle name
* Date & time of purchase (default: `null`)
* Date & time vehicle was fully upgraded (default: `null`)

## Stage data

* Stage ID
* Stage name
* Date & time of purchase (default: `null`)

## Stage/Vehicle event log entry data

* Date & time of event
* Stage (linked by `Stage ID`)
* Vehicle (linked by `Vehicle ID`)
* Distance travelled
* Reason for failure (default: `Driver down`)
  * Driver down
  * Out of fuel
  * Both driver down and out of fuel
* Driver error (`boolean`, default: `false`)
* Likely hood of future improvement
  * Scale: 0 - 5 (default: `3`)
    * 0 = no chance
    * 5 = definitely
* Coins collected (default: `null`)
* Diamonds collected (default: `null`)
* Fuel collected (default: `null`)
* Back flips (default: `null`)
* Front flips (default: `null`)

## Vehicle information view

Renders vehicle data plus
* Total distance travelled for vehicle
* Maximum Longest distance for vehicle
* Minimum Longest distance for vehicle
* Average Longest distance for vehicle
* Sortable table with the following columns:
  * Stage name
    > Stage name should be linked to "Stage information view"
  * Longest distance travelled
  * Value for "Likely hood of future improvement"
  > Table can be filtered by "longest distance travelled" and/or "Likely hood of future improvement"

## Stage information view

Renders Stage data plus
* Total distance travelled for stage
* Maximum Longest distance for stage
* Minimum Longest distance for stage
* Average Longest distance for stage
* Sortable table with the following columns:
  * Vehicle name
    > Vehicle name should be linked to "Vechicle information view"
  * Longest distance travelled
  * Value for "Likely hood of future improvement"
  > Table can be filtered by "longest distance travelled" and/or "Likely hood of future improvement"
