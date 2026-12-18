export interface MarsImage {
  id: string;
  title: string;
  date: string;
  description: string;
  thumbnail: string;
  image: string;
}

export interface MarsImagesResponse {
  total: number;
  items: MarsImage[];
}
