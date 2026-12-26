---
title: "Embodied AI for RoboCup@Home 2027: Perception and Speech for a Home Robot"
seo_title: "RoboCup@Home 2027: Robot Perception and Offline Speech in ROS 2 | Dun Yan Ong"
description: "Singapore's first RoboCup@Home team, founded at NTU by Dun Yan Ong: free-seat detection, 6-DoF object pose with MAC registration, offline Whisper speech."
date: 2026-10-26 12:00:00 +0800
last_modified_at: 2026-12-25 12:00:00 +0800 # set by hand: the one-commit history hides edit dates
categories: [Competitions]
tags: [robocup, perception, speech, ros2, point-cloud]
image:
  path: /assets/img/projects/robocup/seat-detection-output.jpg
  alt: "Free-seat detection running on the Galaxea R1 head camera"
facts:
  - { label: Result, value: "Qualified, 92/104" }
  - { label: Role, value: "Founder and team lead" }
  - { label: Team, value: "34 members, NTU" }
  - { label: Stack, value: "ROS 2, Jetson AGX Orin" }
---

[RoboCup@Home](https://athome.robocup.org/) is an embodied AI benchmark. A service robot has to perceive a real home, understand the people in it and act: greet guests, fetch objects, follow people and hold a conversation. I founded and lead NTU's 34-member embodied AI team, **Singapore's first RoboCup@Home team**. In December 2026 we **qualified for RoboCup@Home 2027** on our first attempt, scoring **92/104** (cutoff: 78). We compete in the Open Platform League in Nuremberg, Germany, on 15–21 June 2027. This page covers our two robots and the parts of the software stack I built.

**Team links:** [team website](https://www.teamroboeee.sg) · [RoboCup@Home 2027 page](https://www.teamroboeee.sg/competitions/robocup-home-2027) · [Team Description Paper (PDF)](https://www.teamroboeee.sg/papers/teamrobontu_robocup_home2027.pdf) · [qualification video](https://www.youtube.com/watch?v=DskrnVo0jPc) · [software releases](https://team-robo.github.io/web-software_release/)

{% include embed/youtube.html id='DskrnVo0jPc' %}

## The robots

We work with two different robots.

### Galaxea R1: our current development platform

The **Galaxea R1** is a commercial wheeled humanoid: two arms on a lifting torso over a wheeled base. Ours runs ROS 2 Humble on a Jetson AGX Orin, with a RealSense D455 head camera, a Livox MID-360 LiDAR on the chassis and a ReSpeaker microphone array. Our software stack currently runs on the R1.

### Our self-built robot

Separately from the R1, the team is building its own wheeled humanoid: a mecanum-wheel base, a vertical lift and two OpenArm arms.

> **A huge thank you to Aqid, Jing Yang and the hardware team.** This robot is their work, and their contribution has been amazing. None of this hardware would exist without them.
{: .prompt-tip }

![Self-built robot, CAD views](/assets/img/projects/robocup/custom-robot-openarm-cad.jpg)
_The self-built robot with two OpenArm arms, in CAD. Hardware by Aqid, Jing Yang and the hardware team._

![Early prototype CAD](/assets/img/projects/robocup/custom-robot-early-prototype-cad.jpg)
_An early CAD prototype of the self-built robot: a mecanum base, a lift column and an arm. Hardware by Aqid, Jing Yang and the hardware team._

### Software

The software is split into dozens of ROS 2 repositories (perception, manipulation, navigation, speech, behaviour trees) maintained by sub-teams. Tasks are scripted as behaviour trees that call perception and speech services.

## Team Description Paper

Our [Team Description Paper](https://www.teamroboeee.sg/papers/teamrobontu_robocup_home2027.pdf) describes the whole system, and is the work of the full team. It presents two contributions:

- **Cabinet perception.** The robot works out the shelves and free space in a cabinet, then places an object next to similar items, including objects it wasn't given in advance.
- **Manipulation perception.** Given an object named in plain language, the robot estimates its shape, including the side it can't see, and uses that to plan a grasp.

## Free-seat detection

In the guest-receptionist task, the robot must offer a new guest a free seat. "Free" is harder than it sounds: a chair with a bag on it is not free, and a chair hidden behind the person sitting on it still exists.

![Seat detection output](/assets/img/projects/robocup/seat-detection-output.jpg)
_Live output on the R1 head camera: chair 2 is occupied by a person, and chair 1 by an object (a laptop)._

The node runs a 2-second scan at 5 frames per second:

1. **Register depth into colour and fit the floor with RANSAC.** All heights are measured from the floor.
2. **Find seats.** YOLO detects chairs, couches and benches on about four frames. Inside each box, the lowest flat layer between 0.30 and 0.85 m is the seat surface. Couches are split into places about 0.55 m wide.
3. **Remember seats.** A seat stays in a registry while the person sitting on it hides it from YOLO. A seated person with no chair detected underneath creates an implied, occupied seat.
4. **Test each seat, every frame:**
   - **person:** 3D hip keypoints at seat height.
   - **object:** a bag, laptop, phone or book, or depth raised 12 cm above the seat.
   - **free:** at least 40% of the bare surface visible.
   - **absent:** the camera sees through where the seat was.
5. **Decide with hysteresis.** "Occupied" takes effect immediately and holds for 10 s. "Free" needs three free frames in a row and no doubt in the last second. Anything unclear is UNKNOWN, and UNKNOWN is never offered.

It runs entirely on the CPU (about 13 ms per frame plus YOLO) so the GPU stays free for other nodes. In live tests it kept seat identities when people sat down, and never offered an occupied seat. In the example above, the laptop on the person's lap hides their hips, so the seat is marked "object" rather than "person". It's still correctly excluded.

**Code:** [public-perc-seating_detection](https://github.com/Team-Robo/public-perc-seating_detection), with contributions from Khiem Nguyen and Nguyen Hong Son.

## 6-DoF object pose from point clouds

To grasp a known object, the arm needs its full position and orientation. I built a ROS 2 node that registers a reference point cloud of the object against the live D455 cloud using **maximal-clique registration** ([MAC, CVPR 2023](https://github.com/zhangxy0517/3D-Registration-with-Maximal-Cliques)).

The node publishes the object's pose in the camera frame. A quality gate rejects unreliable estimates: when a frame fails the gate, nothing is published, rather than a doubtful pose.

<video class="post-video" src="/assets/img/projects/robocup/mac-registration.mp4" poster="/assets/img/projects/robocup/mac-registration-poster.jpg" data-autoplay muted loop playsinline preload="none" aria-label="MAC registration steps"></video>
_Registration steps: input correspondences, then the compatibility graph, then the maximal clique that decides the pose._

**Code:** [public-core-mac_registration](https://github.com/Team-Robo/public-core-mac_registration)

## Offline speech recognition

Competition venues have unreliable internet, so the robot has to understand speech without the cloud. The pipeline runs fully on the robot:

`four-microphone array → beamformer → voice activity detection → Whisper (whisper.cpp) → transcript`

- **Beamformer.** Combines the four microphones to suppress the robot's own noise before anything else runs.
- **Voice activity detection.** Silero VAD cuts the audio into speech segments, so Whisper only runs when someone is talking.
- **Whisper.** Transcribes each segment on the robot. Junk transcripts are dropped.

The behaviour tree opens a listening window when it expects an answer, and gets the transcript back.

<video class="portrait-video" src="/assets/img/projects/robocup/speech-demo.mp4" poster="/assets/img/projects/robocup/speech-poster.jpg" controls playsinline preload="metadata"></video>
_The robot listening and replying. Its face screen reacts as it does._

**Code:** [public-audio-speech_input](https://github.com/Team-Robo/public-audio-speech_input), built with Khiem Nguyen and Chen Ting-Ju (Cynthia).

## Offline speech output

The robot's voice also runs offline, on the CPU, using [Piper](https://github.com/rhasspy/piper) through sherpa-onnx. Not every sentence is equally urgent, so each one carries a priority.

A battery alert, for example, cuts off a long reply. The reply then resumes, starting one second back so no words are lost.

Khiem Nguyen built the first version, including the interruption. I later rewrote it as a single C++ server and client, replacing separate Python and C++ versions.

**Code:** [public-audio-speech_output](https://github.com/Team-Robo/public-audio-speech_output)

## My role

The self-built robot is the work of **Aqid, Jing Yang and the hardware team**. Thank you. My own contributions:

- Lead the 34-member team, coordinating the perception, manipulation, navigation and speech sub-teams.
- Built the free-seat detector and the MAC pose estimator.
- Co-developed the offline speech-recognition pipeline, including the beamformer, and rewrote the text-to-speech system in C++.
- Maintain the robot bring-up tools (one supervised tmux session for the R1 drivers, plus a battery monitor).
