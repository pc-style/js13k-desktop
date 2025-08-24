from PIL import Image
import os

def resize_images():
    """
    Resizes the hero and cover images to the specified dimensions.
    """
    try:
        # Resize hero image
        if os.path.exists('hero.png'):
            with Image.open('hero.png') as img:
                hero_resized = img.resize((800, 500))
                hero_resized.save('hero_resized.png')
                print("Resized hero.png to 800x500 and saved as hero_resized.png")
        else:
            print("Could not find hero.png in the current directory.")

        # Resize cover image
        if os.path.exists('cover.png'):
            with Image.open('cover.png') as img:
                cover_resized = img.resize((320, 320))
                cover_resized.save('cover_resized.png')
                print("Resized cover.png to 320x320 and saved as cover_resized.png")
        else:
            print("Could not find cover.png in the current directory.")

    except Exception as e:
        print(f"An error occurred: {e}")
        print("Please ensure you have the Pillow library installed: pip install Pillow")

if __name__ == "__main__":
    resize_images()
