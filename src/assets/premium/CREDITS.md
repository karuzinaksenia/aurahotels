# Aura Hotels media

| Local asset | Source and author | License | Changes |
| --- | --- | --- | --- |
| `ritz-paris/cover.jpg` | [Hallway inside the Ritz Paris hotel](https://commons.wikimedia.org/wiki/File:Hallway_inside_the_Ritz_Paris_hotel.jpg), Quintin Soloviev | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Resized and recompressed. |
| `ritz-london/cover.jpg` | [The hotel lobby mid res](https://commons.wikimedia.org/wiki/File:The_hotel_lobby_mid_res.jpg), RT6HPU (Jack Hardy in the photo metadata) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Resized and recompressed. The local image retains the listed license. |
| `fullerton-bay/cover.jpg` | [Lobby hall at The Fullerton Bay Hotel Singapore](https://commons.wikimedia.org/wiki/File:Lobby_hall_with_couches_and_chandelier_at_The_Fullerton_Bay_Hotel_Singapore.jpg), Basile Morin | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Resized and recompressed. The local image retains the listed license. |
| `suite/cover.jpg` | [Luxurious hotel room with king-size bed and seating area](https://unsplash.com/photos/luxurious-hotel-room-with-king-size-bed-and-seating-area-ZyyobP6qcvY), Antonio Araujo | [Unsplash License](https://unsplash.com/license) | Resized and recompressed. The original does not identify a property. |
| `suite-video.mp4`, `suite-poster/cover.jpg` | [Luxury hotel room panning shot](https://mixkit.co/free-stock-video/luxury-hotel-room-panning-shot-4196/), Mixkit | [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree) | Trimmed to 4.5 seconds. Poster is a frame from the clip. |
| `terrace-video.mp4`, `terrace-poster/cover.jpg` | [White luxury boutique hotel room](https://mixkit.co/free-stock-video/white-luxury-boutique-hotel-room-4046/), Mixkit | [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree) | Trimmed to 4.5 seconds. Poster is a frame from the clip. |
| `lounge-video.mp4`, `lounge-poster/cover.jpg` | [Pan shot of the interior of a hotel room](https://mixkit.co/free-stock-video/pan-shot-of-the-interior-of-a-hotel-room-4198/), Mixkit | [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree) | Trimmed to 4.5 seconds. Poster is a frame from the clip. |

## Home page film (0.6.1)

The current carousel uses only the five clips selected by the Aura team.
The Mixkit assets above are archived. The previous stock montage is preserved in release 0.6.0.

| Start | Original | Input for scripts/hero.sh | Source size |
| --- | --- | --- | --- |
| 0 s | Домик | villa.mp4 | 1280×720 |
| 5 s | Остров | island.mp4 | 702×396 |
| 10 s | Закат | sunset.mp4 | 640×352 |
| 15 s | Плаза | plaza.mp4 | 736×414 |
| 20 s | Нью-Йорк | nyc.mp4 | 736×414 |

The three HLS clips were remuxed from the highest rendition listed in each supplied playlist.
Run `sh scripts/hero.sh /path/to/inputs` with FFmpeg and the five MP4 files named above.
The 25-second silent loop uses 21-frame dissolves at 30 fps. The last dissolve links directly to the first scene.
The 1280×720 wide export and 720×720 mobile crop share the same timeline. The five fallback posters are frames of this film.

## Home page photography (0.7.0)

The seven backgrounds in `../continents/` and eight destination cards in `../trips/` use JPEG files supplied by the Aura team in the Aura-Continents and Aura-Trip-Ideas archives. The files are unchanged apart from their names. The page crops them responsively with CSS.
