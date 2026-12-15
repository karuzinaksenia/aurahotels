# Aura Hotels media

| Local asset | Source and author | License | Changes |
| --- | --- | --- | --- |
| `ritz-paris.jpg` | [Hallway inside the Ritz Paris hotel](https://commons.wikimedia.org/wiki/File:Hallway_inside_the_Ritz_Paris_hotel.jpg), Quintin Soloviev | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Resized and recompressed. |
| `ritz-london.jpg` | [The hotel lobby mid res](https://commons.wikimedia.org/wiki/File:The_hotel_lobby_mid_res.jpg), RT6HPU (Jack Hardy in the photo metadata) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Resized and recompressed. The local image retains the listed license. |
| `fullerton-bay.jpg` | [Lobby hall at The Fullerton Bay Hotel Singapore](https://commons.wikimedia.org/wiki/File:Lobby_hall_with_couches_and_chandelier_at_The_Fullerton_Bay_Hotel_Singapore.jpg), Basile Morin | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Resized and recompressed. The local image retains the listed license. |
| `suite.jpg` | [Luxurious hotel room with king-size bed and seating area](https://unsplash.com/photos/luxurious-hotel-room-with-king-size-bed-and-seating-area-ZyyobP6qcvY), Antonio Araujo | [Unsplash License](https://unsplash.com/license) | Resized and recompressed. The original does not identify a property. |
| `suite-video.mp4`, `suite-poster.jpg` | [Luxury hotel room panning shot](https://mixkit.co/free-stock-video/luxury-hotel-room-panning-shot-4196/), Mixkit | [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree) | Trimmed to 4.5 seconds. Poster is a frame from the clip. |
| `terrace-video.mp4`, `terrace-poster.jpg` | [White luxury boutique hotel room](https://mixkit.co/free-stock-video/white-luxury-boutique-hotel-room-4046/), Mixkit | [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree) | Trimmed to 4.5 seconds. Poster is a frame from the clip. |
| `lounge-video.mp4`, `lounge-poster.jpg` | [Pan shot of the interior of a hotel room](https://mixkit.co/free-stock-video/pan-shot-of-the-interior-of-a-hotel-room-4198/), Mixkit | [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree) | Trimmed to 4.5 seconds. Poster is a frame from the clip. |

## Home page film (0.6.0)

The Mixkit video files above are archived and no longer served. The five shots in the current tour are edited from UHD footage under the [Pexels License](https://www.pexels.com/license/). They illustrate destinations and do not identify booked properties.

| Start | Original | Creator | Input filename |
| --- | --- | --- | --- |
| 0 s | [An aerial view of the resort and pool](https://www.pexels.com/video/an-aerial-view-of-the-resort-and-pool-17401963/) | Andres Daza | `17401963-24.mp4` |
| 5 s | [Aerial View of a Tropical Beach](https://www.pexels.com/video/aerial-view-of-a-tropical-beach-13551850/) | Hiurich G. | `13551850-60.mp4` |
| 10 s | [The swimming pool at or near hotel](https://www.pexels.com/video/the-swimming-pool-at-or-near-hotel-20057397/) | Serg Alesenko | `20057397-24.mp4` |
| 15 s | [Drone Footage of a City During Golden Hour](https://www.pexels.com/video/drone-footage-of-a-city-during-golden-hour-7066748/) | Laura Tancredi | `7066748-24.mp4` |
| 20 s | [Historic Luxury Hotel](https://www.pexels.com/video/historic-luxury-hotel-18149682/) | Scott Unfried | `18149682-24.mp4` |

Run `sh scripts/hero.sh /path/to/inputs` with FFmpeg and the five files named above.
The edit trims and retimes the clips, adjusts colour and adds 18-frame dissolves including the wrap to the start.
The 25-second H.264 loop has three encodes, 3840×2160, 1920×1080 and a central 960×1080 crop for phones. Still frames scene-0 through scene-4 are extracted at each chapter.
The UHD encode is stored in two parts for upload size limits. Webpack joins them at build time into one MP4.
